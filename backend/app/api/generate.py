import datetime
import asyncio
import ipaddress
import httpx
from urllib.parse import urlparse
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete as sa_delete, case
from sqlalchemy.orm.attributes import flag_modified
from app.database import get_db, async_session
from app.utils.datetime_utils import to_utc_iso
from app.schemas import (
    ModelListItem, ModelParamsResponse, PaginatedResponse,
    GenerateImageRequest, GenerateVideoRequest,
    GenerationResponse, TaskStatusResponse, MessageResponse
)
from app.utils.auth import get_current_user
from app.models import AIModel, Generation, GenerationStatus, User
from app.services.generate_service import GenerateService
from app.services.credit_service import CreditService
from app.services.ai_provider.factory import AIProviderFactory
from app.config import settings
import uuid

router = APIRouter(prefix="/api/v1", tags=["生成"])

proxy_router = APIRouter(prefix="/api/v1/proxy", tags=["代理"])

# 后台任务引用集合，防止被 GC 回收导致静默取消
_background_tasks: set = set()

MAX_GLOBAL_CONCURRENT = 50
_global_semaphore = asyncio.Semaphore(MAX_GLOBAL_CONCURRENT)


def _register_background_task(task):
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)


def _is_private_hostname(hostname: str) -> bool:
    try:
        ip = ipaddress.ip_address(hostname)
        return ip.is_private or ip.is_loopback or ip.is_reserved or ip.is_link_local
    except ValueError:
        if hostname in ("localhost", "localhost.localdomain"):
            return True
        try:
            import socket
            resolved_ip = socket.getaddrinfo(hostname, None, socket.AF_INET, socket.SOCK_STREAM)
            for _, _, _, _, addr in resolved_ip:
                ip = ipaddress.ip_address(addr[0])
                if ip.is_private or ip.is_loopback or ip.is_reserved or ip.is_link_local:
                    return True
        except (socket.gaierror, OSError):
            pass
        return False


def resolve_upload_urls(urls: list[str] | None, request: Request) -> list[str] | None:
    if not urls:
        return urls
    base = str(request.base_url).rstrip("/")
    base = base.replace("0.0.0.0", "127.0.0.1")
    resolved = []
    for url in urls:
        if url.startswith("/api/v1/upload/"):
            resolved.append(f"{base}{url}")
        else:
            resolved.append(url)
    return resolved


async def _background_process_image(generation_id: str, model_id: str, params: dict):
    from app.services.storage_service import download_to_local

    async with async_session() as db:
        try:
            stmt = select(Generation).where(Generation.id == generation_id)
            result = await db.execute(stmt)
            generation = result.scalar_one_or_none()
            if not generation:
                return
            if generation.status == GenerationStatus.cancelled:
                return

            generation.status = GenerationStatus.queued
            await db.commit()
        except Exception:
            return

    async with _global_semaphore:
        async with async_session() as db:
            try:
                stmt = select(Generation).where(Generation.id == generation_id)
                result = await db.execute(stmt)
                generation = result.scalar_one_or_none()
                if not generation:
                    return
                if generation.status == GenerationStatus.cancelled:
                    return

                generation.status = GenerationStatus.processing
                await db.commit()

                stmt_m = select(AIModel).where(AIModel.id == model_id)
                result_m = await db.execute(stmt_m)
                model = result_m.scalar_one_or_none()
                if not model:
                    generation.status = GenerationStatus.failed
                    generation.error_message = "模型不存在"
                    await db.commit()
                    return

                gen_service = GenerateService(db)
                ai_result = await gen_service.generate_image(generation, model)

                generation.status = GenerationStatus.completed
                original_urls = ai_result.get("images", [])
                local_urls = []
                for url in original_urls:
                    local_url = await download_to_local(url, "image")
                    local_urls.append(local_url or url)
                generation.result_urls = local_urls
                flag_modified(generation, "result_urls")
                if local_urls:
                    generation.result_url = local_urls[0]
                generation.completed_at = datetime.datetime.now(datetime.timezone.utc)
                await db.commit()

            except Exception as e:
                try:
                    stmt = select(Generation).where(Generation.id == generation_id)
                    result = await db.execute(stmt)
                    generation = result.scalar_one_or_none()
                    if generation and generation.status not in (GenerationStatus.cancelled, GenerationStatus.completed):
                        generation.status = GenerationStatus.failed
                        err_type = type(e).__name__
                        err_msg = str(e) or "生成失败"
                        generation.error_message = f"[{err_type}] {err_msg}"[:2000]
                        await CreditService.refund_credits(
                            db, generation.user_id, generation.cost_credits,
                            generation.id, "图片生成失败退款"
                        )
                        await db.commit()
                except Exception as refund_err:
                    import logging
                    logging.getLogger(__name__).exception(f"图片生成失败退款异常 generation_id={generation_id}: {refund_err}")


async def _background_process_video(generation_id: str, model_id: str, params: dict):
    async with async_session() as db:
        try:
            stmt = select(Generation).where(Generation.id == generation_id)
            result = await db.execute(stmt)
            generation = result.scalar_one_or_none()
            if not generation:
                return
            if generation.status == GenerationStatus.cancelled:
                return

            generation.status = GenerationStatus.queued
            await db.commit()
        except Exception:
            return

    async with _global_semaphore:
        async with async_session() as db:
            try:
                stmt = select(Generation).where(Generation.id == generation_id)
                result = await db.execute(stmt)
                generation = result.scalar_one_or_none()
                if not generation:
                    return
                if generation.status == GenerationStatus.cancelled:
                    return

                generation.status = GenerationStatus.pending
                await db.commit()

                stmt_m = select(AIModel).where(AIModel.id == model_id)
                result_m = await db.execute(stmt_m)
                model = result_m.scalar_one_or_none()
                if not model:
                    generation.status = GenerationStatus.failed
                    generation.error_message = "模型不存在"
                    await db.commit()
                    return

                gen_service = GenerateService(db)
                task_id = await gen_service.submit_video_generation(generation_id)
                generation.task_id = task_id
                generation.status = GenerationStatus.processing
                await db.commit()

            except Exception as e:
                try:
                    stmt = select(Generation).where(Generation.id == generation_id)
                    result = await db.execute(stmt)
                    generation = result.scalar_one_or_none()
                    if generation and generation.status not in (GenerationStatus.cancelled, GenerationStatus.completed):
                        generation.status = GenerationStatus.failed
                        err_type = type(e).__name__
                        err_msg = str(e) or "任务提交失败"
                        generation.error_message = f"[{err_type}] {err_msg}"[:2000]
                        await CreditService.refund_credits(
                            db, generation.user_id, generation.cost_credits,
                            generation.id, "视频生成失败退款"
                        )
                        await db.commit()
                except Exception as refund_err:
                    import logging
                    logging.getLogger(__name__).exception(f"视频生成失败退款异常 generation_id={generation_id}: {refund_err}")


@proxy_router.get("/image")
async def proxy_image(
    url: str = Query(..., description="原始图片/视频URL"),
    current_user: dict = Depends(get_current_user),
):
    parsed = urlparse(url)

    if parsed.scheme not in ("http", "https"):
        raise HTTPException(status_code=400, detail="仅允许 HTTP/HTTPS 协议")

    if not parsed.hostname:
        raise HTTPException(status_code=400, detail="无效的URL")

    if _is_private_hostname(parsed.hostname):
        raise HTTPException(status_code=403, detail="禁止访问内网地址")

    if parsed.hostname in ("169.254.169.254", "metadata.google.internal", "100.100.100.200"):
        raise HTTPException(status_code=403, detail="禁止访问云服务元数据")

    allowed_domains = settings.proxy_allowed_domain_list
    if not allowed_domains:
        raise HTTPException(status_code=403, detail="代理功能未配置允许的域名")
    if parsed.hostname not in allowed_domains:
        raise HTTPException(status_code=403, detail="不允许代理该域名")

    try:
        async with httpx.AsyncClient(follow_redirects=False, timeout=60.0) as client:
            async with client.stream("GET", url) as resp:
                resp.raise_for_status()
                content_type = resp.headers.get("content-type", "application/octet-stream")
                content_length = resp.headers.get("content-length")
                if content_length and int(content_length) > 50 * 1024 * 1024:
                    raise HTTPException(status_code=413, detail="代理文件过大（超过50MB）")

                async def _stream():
                    total = 0
                    async for chunk in resp.aiter_bytes(chunk_size=65536):
                        total += len(chunk)
                        if total > 50 * 1024 * 1024:
                            break
                        yield chunk

                return StreamingResponse(
                    _stream(),
                    media_type=content_type,
                    headers={
                        "Cache-Control": "public, max-age=86400",
                    },
                )
    except httpx.HTTPStatusError:
        raise HTTPException(status_code=502, detail="上游请求失败")
    except httpx.RequestError:
        raise HTTPException(status_code=504, detail="上游请求超时或不可达")


# ============ 模型接口 ============

model_router = APIRouter(prefix="/api/v1/models", tags=["模型"])


@model_router.get("/list", response_model=list[ModelListItem])
async def get_model_list(
    type: str = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(AIModel).where(AIModel.is_active.is_(True))
    if type:
        stmt = stmt.where(AIModel.type == type)
    stmt = stmt.order_by(AIModel.sort_order, AIModel.created_at)
    result = await db.execute(stmt)
    models = result.scalars().all()
    return [ModelListItem.model_validate(m) for m in models]


@model_router.get("/{model_id}/params", response_model=ModelParamsResponse)
async def get_model_params(model_id: str, db: AsyncSession = Depends(get_db)):
    stmt = select(AIModel).where(AIModel.id == model_id, AIModel.is_active.is_(True))
    result = await db.execute(stmt)
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在或已禁用")
    return ModelParamsResponse.model_validate(model)


# ============ 作品详情（做同款） ============

gallery_router = APIRouter(prefix="/api/v1/gallery", tags=["作品"])


@gallery_router.get("/featured")
async def get_featured_gallery(
    page: int = 1,
    page_size: int = 20,
    level: str = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(Generation, User.username)
        .join(User, Generation.user_id == User.id)
        .where(
            Generation.status == "completed",
            Generation.gallery_status.isnot(None),
        )
    )

    if level and level in ("featured", "excellent", "good"):
        stmt = stmt.where(Generation.gallery_status == level)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar() or 0

    order_map = {"featured": 1, "excellent": 2, "good": 3}
    stmt = stmt.order_by(
        case(order_map, value=Generation.gallery_status, else_=4),
        Generation.created_at.desc(),
    )
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(stmt)
    rows = result.fetchall()

    items = []
    model_ids = set()
    for g, username in rows:
        model_ids.add(g.model_id)

    model_name_map = {}
    if model_ids:
        m_result = await db.execute(select(AIModel.id, AIModel.name).where(AIModel.id.in_(model_ids)))
        model_name_map = {row[0]: row[1] for row in m_result.fetchall()}

    for g, username in rows:
        urls = g.result_urls if g.result_urls else ([g.result_url] if g.result_url else [])
        items.append({
            "id": g.id,
            "type": g.type,
            "prompt": g.prompt,
            "negative_prompt": g.negative_prompt,
            "params": g.params,
            "result_url": g.result_url,
            "result_urls": urls,
            "model_name": model_name_map.get(g.model_id, "未知模型"),
            "username": username,
            "gallery_status": g.gallery_status,
            "created_at": to_utc_iso(g.created_at),
        })

    return {"items": items, "total": total}


@gallery_router.get("/{generation_id}")
async def get_creation_detail(
    generation_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Generation).where(
        Generation.id == generation_id,
        Generation.user_id == current_user["sub"],
    )
    result = await db.execute(stmt)
    g = result.scalar_one_or_none()
    if not g:
        raise HTTPException(status_code=404, detail="作品不存在")

    model_stmt = select(AIModel.name).where(AIModel.id == g.model_id)
    model_result = await db.execute(model_stmt)
    model_name = model_result.scalar_one_or_none() or "未知模型"

    return {
        "id": g.id,
        "type": g.type,
        "prompt": g.prompt,
        "negative_prompt": g.negative_prompt,
        "params": g.params,
        "result_url": g.result_url,
        "result_urls": g.result_urls,
        "model_id": g.model_id,
        "model_name": model_name,
        "cost_credits": g.cost_credits,
        "created_at": to_utc_iso(g.created_at),
    }


# ============ 生成接口 ============

generate_router = APIRouter(prefix="/api/v1/generate", tags=["生成"])

@generate_router.post("/image", response_model=GenerationResponse)
async def generate_image(
    request: GenerateImageRequest,
    http_request: Request,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = current_user["sub"]

    processing_count_stmt = select(func.count()).select_from(Generation).where(
        Generation.user_id == user_id,
        Generation.status.in_([GenerationStatus.pending, GenerationStatus.queued, GenerationStatus.processing]),
    )
    processing_count = (await db.execute(processing_count_stmt)).scalar_one()
    if processing_count >= 5:
        raise HTTPException(status_code=429, detail="生成中的任务已达上限（5条），请等待完成后再试")

    stmt = select(AIModel).where(AIModel.id == request.model_id, AIModel.is_active.is_(True))
    result = await db.execute(stmt)
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在或已禁用")
    if model.type != "image":
        raise HTTPException(status_code=400, detail="该模型不支持图片生成")

    cost = CreditService.calculate_cost(model, request.params)

    try:
        await CreditService.deduct_credits(db, user_id, cost, model.id, "图片生成")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # 在 commit 之前重新检查并发限制（防止竞态）
    await db.flush()
    processing_count_stmt = select(func.count()).select_from(Generation).where(
        Generation.user_id == user_id,
        Generation.status.in_([GenerationStatus.pending, GenerationStatus.queued, GenerationStatus.processing]),
    )
    processing_count = (await db.execute(processing_count_stmt)).scalar_one()
    if processing_count > 5:
        await db.rollback()
        raise HTTPException(status_code=429, detail="生成中的任务已达上限（5条），请等待完成后再试")

    params = dict(request.params)
    if request.images:
        params["images"] = resolve_upload_urls(request.images, http_request)

    generation = Generation(
        id=str(uuid.uuid4()),
        user_id=user_id,
        model_id=request.model_id,
        type="image",
        prompt=request.prompt,
        negative_prompt=request.negative_prompt,
        params=params,
        status=GenerationStatus.processing,
        cost_credits=cost,
    )
    db.add(generation)
    await db.commit()
    await db.refresh(generation)

    task = asyncio.create_task(
        _background_process_image(generation.id, model.id, params)
    )
    _register_background_task(task)

    return GenerationResponse.model_validate(generation)


@generate_router.post("/video", response_model=GenerationResponse)
async def generate_video(
    request: GenerateVideoRequest,
    http_request: Request,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = current_user["sub"]

    processing_count_stmt = select(func.count()).select_from(Generation).where(
        Generation.user_id == user_id,
        Generation.status.in_([GenerationStatus.pending, GenerationStatus.queued, GenerationStatus.processing]),
    )
    processing_count = (await db.execute(processing_count_stmt)).scalar_one()
    if processing_count >= 5:
        raise HTTPException(status_code=429, detail="生成中的任务已达上限（5条），请等待完成后再试")

    stmt = select(AIModel).where(AIModel.id == request.model_id, AIModel.is_active.is_(True))
    result = await db.execute(stmt)
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在或已禁用")
    if model.type != "video":
        raise HTTPException(status_code=400, detail="该模型不支持视频生成")

    cost = CreditService.calculate_cost(model, request.params)

    try:
        await CreditService.deduct_credits(db, user_id, cost, model.id, "视频生成")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    params = dict(request.params)
    if request.images:
        params["images"] = resolve_upload_urls(request.images, http_request)
    if request.videos:
        params["videos"] = resolve_upload_urls(request.videos, http_request)
    if request.audios:
        params["audios"] = resolve_upload_urls(request.audios, http_request)

    generation = Generation(
        id=str(uuid.uuid4()),
        user_id=user_id,
        model_id=request.model_id,
        type="video",
        prompt=request.prompt,
        params=params,
        status=GenerationStatus.pending,
        cost_credits=cost,
    )
    db.add(generation)

    # 在 commit 之前重新检查并发限制（防止竞态）
    await db.flush()
    processing_count_stmt = select(func.count()).select_from(Generation).where(
        Generation.user_id == user_id,
        Generation.status.in_([GenerationStatus.pending, GenerationStatus.queued, GenerationStatus.processing]),
    )
    processing_count = (await db.execute(processing_count_stmt)).scalar_one()
    if processing_count > 5:
        await db.rollback()
        raise HTTPException(status_code=429, detail="生成中的任务已达上限（5条），请等待完成后再试")

    await db.commit()
    await db.refresh(generation)

    task = asyncio.create_task(
        _background_process_video(generation.id, model.id, params)
    )
    _register_background_task(task)

    return GenerationResponse.model_validate(generation)


@generate_router.get("/tasks/{generation_id}", response_model=TaskStatusResponse)
async def get_task_status(
    generation_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Generation).where(
        Generation.id == generation_id,
        Generation.user_id == current_user["sub"]
    )
    result = await db.execute(stmt)
    generation = result.scalar_one_or_none()
    if not generation:
        raise HTTPException(status_code=404, detail="任务不存在")

    if generation.status in (GenerationStatus.pending, GenerationStatus.queued, GenerationStatus.processing) and generation.task_id:
        try:
            gen_service = GenerateService(db)
            model_stmt = select(AIModel).where(AIModel.id == generation.model_id)
            model_result = await db.execute(model_stmt)
            model = model_result.scalar_one_or_none()
            if model:
                api_key = await gen_service._get_api_key(db, model.id)
                provider = AIProviderFactory.get_provider(model)
                status_result = await provider.check_status(generation.task_id, api_key, settings.AI_API_BASE_URL)

                if status_result.get("status") == "completed":
                    from app.services.storage_service import download_to_local

                    video_url = status_result.get("video_url")
                    local_url = await download_to_local(video_url, "video") if video_url else None
                    generation.status = GenerationStatus.completed
                    generation.result_url = local_url or video_url
                    if status_result.get("metadata"):
                        generation.metadata_ = status_result["metadata"]
                        from sqlalchemy.orm.attributes import flag_modified
                        flag_modified(generation, "metadata_")
                    generation.completed_at = datetime.datetime.now(datetime.timezone.utc)
                    await db.commit()
                    await db.refresh(generation)
                elif status_result.get("status") == "failed":
                    generation.status = GenerationStatus.failed
                    generation.error_message = status_result.get("error", "生成失败")
                    await CreditService.refund_credits(db, generation.user_id, generation.cost_credits, generation.id, "视频生成失败退款")
                    await db.commit()
                    await db.refresh(generation)
        except Exception:
            import logging
            logging.getLogger(__name__).exception(f"视频状态检查异常 generation_id={generation_id}")

    return TaskStatusResponse.model_validate(generation)


@generate_router.get("/history", response_model=PaginatedResponse)
async def get_history(
    type: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = current_user["sub"]
    offset = (page - 1) * page_size

    query = select(Generation).where(Generation.user_id == user_id)
    count_query = select(func.count()).select_from(Generation).where(Generation.user_id == user_id)

    if type:
        query = query.where(Generation.type == type)
        count_query = count_query.where(Generation.type == type)
    if status:
        query = query.where(Generation.status == status)
        count_query = count_query.where(Generation.status == status)

    total = (await db.execute(count_query)).scalar_one()

    query = query.order_by(Generation.created_at.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    generations = result.scalars().all()

    model_ids = list(set(g.model_id for g in generations))
    model_map = {}
    if model_ids:
        model_result = await db.execute(select(AIModel.id, AIModel.name).where(AIModel.id.in_(model_ids)))
        model_map = dict(model_result.all())

    items = []
    for g in generations:
        item = GenerationResponse.model_validate(g)
        item.model_name = model_map.get(g.model_id)
        items.append(item)

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


@generate_router.delete("/{generation_id}", response_model=MessageResponse)
async def delete_generation(
    generation_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Generation).where(
        Generation.id == generation_id,
        Generation.user_id == current_user["sub"]
    )
    result = await db.execute(stmt)
    generation = result.scalar_one_or_none()
    if not generation:
        raise HTTPException(status_code=404, detail="记录不存在")

    if generation.status in (GenerationStatus.pending, GenerationStatus.queued, GenerationStatus.processing):
        # 先标记为 cancelled，防止后台任务再次退款
        generation.status = GenerationStatus.cancelled
        if generation.cost_credits > 0:
            await CreditService.refund_credits(
                db, generation.user_id, generation.cost_credits,
                generation.id, "删除生成记录退款"
            )

    from app.services.storage_service import delete_local_file
    if generation.result_url:
        delete_local_file(generation.result_url)
    if generation.result_urls:
        for url in generation.result_urls:
            delete_local_file(url)

    await db.delete(generation)
    await db.commit()
    return MessageResponse(message="已删除")
