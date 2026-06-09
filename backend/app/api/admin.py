import uuid
import secrets
import json
import re
import os
import zipfile


def _escape_like(s: str) -> str:
    return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
import shutil
import tempfile
import sqlite3 as _sqlite3
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.schemas import (
    PaginatedResponse, MessageResponse,
    AdminCreateModelRequest, AdminUpdateModelRequest,
    AdminCreateApiKeyRequest, AdminUpdateUserRequest,
    AdminToggleApiKeyRequest, AdminRechargeRequest, ModelListItem, CreditLogResponse,
    ModelParamsResponse, UserProfile, InviteCodeResponse, AdminGenerateInviteCodeRequest
)
from app.schemas.workflow import SystemConfigUpdate, WorkflowStatusUpdate, GrantWorkflowRequest
from app.utils.auth import get_current_admin
from app.config import settings
from app.models import (
    User, UserRole, UserStatus, AIModel, ApiKey,
    Generation, GenerationStatus, GalleryStatus, CreditLog, CreditLogReason,
    InviteCode, InviteCodeStatus,
    WorkflowTemplate, WorkflowRun, WorkflowPermission, WorkflowPricing,
    SystemConfig, AdminAuditLog,
)
from app.utils.encryption import encrypt_api_key, decrypt_api_key, mask_api_key
from app.utils.datetime_utils import to_utc_iso
from app.services.credit_service import CreditService
from datetime import datetime, timezone

router = APIRouter(prefix="/api/v1/admin", tags=["管理后台"], dependencies=[Depends(get_current_admin)])


# ============ 数据概览 ============

@router.get("/dashboard")
async def get_dashboard(db: AsyncSession = Depends(get_db)):
    total_users = (await db.execute(select(func.count()).select_from(User))).scalar_one()
    total_generations = (await db.execute(select(func.count()).select_from(Generation))).scalar_one()
    total_image_gens = (await db.execute(
        select(func.count()).select_from(Generation).where(Generation.type == "image")
    )).scalar_one()
    total_video_gens = (await db.execute(
        select(func.count()).select_from(Generation).where(Generation.type == "video")
    )).scalar_one()
    total_credits_used = (await db.execute(
        select(func.sum(Generation.cost_credits)).where(Generation.status == GenerationStatus.completed)
    )).scalar_one() or 0
    processing_count = (await db.execute(
        select(func.count()).select_from(Generation).where(Generation.status == GenerationStatus.processing)
    )).scalar_one()

    # 今日统计
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_users = (await db.execute(
        select(func.count()).select_from(User).where(User.created_at >= today_start)
    )).scalar_one()
    today_generations = (await db.execute(
        select(func.count()).select_from(Generation).where(Generation.created_at >= today_start)
    )).scalar_one()

    # 活跃模型数
    active_models = (await db.execute(
        select(func.count()).select_from(AIModel).where(AIModel.is_active.is_(True))
    )).scalar_one()

    # 最近任务
    recent_stmt = (
        select(Generation)
        .order_by(Generation.created_at.desc())
        .limit(10)
    )
    recent_result = await db.execute(recent_stmt)
    recent_generations = recent_result.scalars().all()

    user_ids = list(set(g.user_id for g in recent_generations))
    user_map = {}
    if user_ids:
        user_result = await db.execute(select(User.id, User.username).where(User.id.in_(user_ids)))
        user_map = dict(user_result.all())

    model_ids = list(set(g.model_id for g in recent_generations))
    model_map = {}
    if model_ids:
        model_result = await db.execute(select(AIModel.id, AIModel.name).where(AIModel.id.in_(model_ids)))
        model_map = dict(model_result.all())

    recent_tasks = []
    for g in recent_generations:
        recent_tasks.append({
            "id": g.id,
            "user_id": g.user_id,
            "username": user_map.get(g.user_id, "未知"),
            "type": g.type,
            "model_id": g.model_id,
            "model_name": model_map.get(g.model_id, "未知"),
            "prompt": g.prompt,
            "status": g.status,
            "result_url": g.result_url,
            "result_urls": g.result_urls,
            "error_message": g.error_message,
            "cost_credits": g.cost_credits,
            "gallery_status": g.gallery_status,
            "created_at": to_utc_iso(g.created_at),
        })

    return {
        "total_users": total_users,
        "total_generations": total_generations,
        "total_image_gens": total_image_gens,
        "total_video_gens": total_video_gens,
        "total_credits_used": total_credits_used,
        "processing_count": processing_count,
        "today_users": today_users,
        "today_generations": today_generations,
        "active_models": active_models,
        "recent_tasks": recent_tasks,
    }


# ============ 生成任务 ============

@router.get("/generations", response_model=PaginatedResponse)
async def get_generations(
    search: str = None,
    type: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
):
    query = select(Generation)
    count_query = select(func.count()).select_from(Generation)

    if type:
        query = query.where(Generation.type == type)
        count_query = count_query.where(Generation.type == type)
    if status:
        query = query.where(Generation.status == status)
        count_query = count_query.where(Generation.status == status)

    if search:
        user_subquery = select(User.id).where(User.username.ilike(f"%{_escape_like(search)}%", escape="\\"))
        query = query.where(Generation.user_id.in_(user_subquery))
        count_query = count_query.where(Generation.user_id.in_(user_subquery))

    total = (await db.execute(count_query)).scalar_one()
    offset = (page - 1) * page_size
    query = query.order_by(Generation.created_at.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    generations = result.scalars().all()

    user_ids = list(set(g.user_id for g in generations))
    user_map = {}
    if user_ids:
        user_result = await db.execute(select(User.id, User.username).where(User.id.in_(user_ids)))
        user_map = dict(user_result.all())

    model_ids = list(set(g.model_id for g in generations))
    model_map = {}
    if model_ids:
        model_result = await db.execute(select(AIModel.id, AIModel.name).where(AIModel.id.in_(model_ids)))
        model_map = dict(model_result.all())

    items = []
    for g in generations:
        items.append({
            "id": g.id,
            "user_id": g.user_id,
            "username": user_map.get(g.user_id, "未知"),
            "type": g.type,
            "model_id": g.model_id,
            "model_name": model_map.get(g.model_id, "未知"),
            "prompt": g.prompt,
            "negative_prompt": g.negative_prompt,
            "params": g.params,
            "status": g.status,
            "result_url": g.result_url,
            "result_urls": g.result_urls,
            "error_message": g.error_message,
            "cost_credits": g.cost_credits,
            "created_at": to_utc_iso(g.created_at),
            "completed_at": to_utc_iso(g.completed_at),
        })

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


# ============ 画廊管理 ============

@router.put("/generations/{generation_id}/gallery", response_model=MessageResponse)
async def set_gallery_status(
    generation_id: str,
    body: dict,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    gallery_status = body.get("gallery_status")

    stmt = select(Generation).where(Generation.id == generation_id)
    result = await db.execute(stmt)
    generation = result.scalar_one_or_none()
    if not generation:
        raise HTTPException(status_code=404, detail="生成记录不存在")

    if generation.status != "completed":
        raise HTTPException(status_code=400, detail="只能推荐已完成的生成记录")

    if gallery_status and gallery_status not in ("featured", "excellent", "good"):
        raise HTTPException(status_code=400, detail="推荐等级无效，可选: featured, excellent, good")

    generation.gallery_status = gallery_status or None
    await db.commit()

    action = f"设置推荐等级为 {gallery_status}" if gallery_status else "取消推荐"
    log = AdminAuditLog(
        admin_id=current_user["sub"], action="set_gallery_status",
        target_type="generation", target_id=generation_id,
        detail=f"生成记录 {generation_id[:8]}... {action}",
    )
    db.add(log)
    await db.commit()

    return MessageResponse(message=action + "成功")


@router.put("/generations/batch-gallery", response_model=MessageResponse)
async def batch_set_gallery_status(
    body: dict,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    ids = body.get("ids", [])
    gallery_status = body.get("gallery_status")

    if gallery_status not in ("featured", "excellent", "good"):
        raise HTTPException(status_code=400, detail="推荐等级无效")

    if not ids:
        raise HTTPException(status_code=400, detail="请选择记录")

    stmt = select(Generation).where(
        Generation.id.in_(ids),
        Generation.status == "completed",
    )
    result = await db.execute(stmt)
    generations = result.scalars().all()

    updated = 0
    for g in generations:
        g.gallery_status = gallery_status
        updated += 1

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="batch_set_gallery",
        target_type="generation", target_id=",".join(ids[:5]),
        detail=f"批量设置 {updated} 条记录推荐等级为 {gallery_status}",
    )
    db.add(log)
    await db.commit()

    return MessageResponse(message=f"已设置 {updated} 条记录的推荐等级为 {gallery_status}")


# ============ 数据库备份与恢复 ============

@router.get("/database/export")
async def export_database(
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    from fastapi.responses import FileResponse

    db_url = settings.DATABASE_URL
    db_path = db_url.replace("sqlite+aiosqlite:///", "")
    if db_path.startswith("./"):
        db_path = db_path[2:]
    if not os.path.exists(db_path):
        raise HTTPException(status_code=404, detail="数据库文件不存在")

    tmp_dir = tempfile.mkdtemp()
    tmp_db_path = os.path.join(tmp_dir, "database.db")
    tmp_zip_path = os.path.join(tmp_dir, "export.zip")

    try:
        conn = _sqlite3.connect(db_path)
        backup_conn = _sqlite3.connect(tmp_db_path)
        conn.backup(backup_conn)
        conn.close()
        backup_conn.commit()
        backup_conn.close()

        upload_dir = os.path.realpath(settings.UPLOAD_DIR)
        file_count = 0
        with zipfile.ZipFile(tmp_zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.write(tmp_db_path, "database.db")
            for subdir in ("images", "videos"):
                sub_path = os.path.join(upload_dir, subdir)
                if not os.path.isdir(sub_path):
                    continue
                for fname in os.listdir(sub_path):
                    fpath = os.path.join(sub_path, fname)
                    if os.path.isfile(fpath):
                        zf.write(fpath, f"uploads/{subdir}/{fname}")
                        file_count += 1

        log = AdminAuditLog(
            admin_id=current_user["sub"], action="export_database",
            target_type="database", target_id="all",
            detail=f"导出数据库备份（含 {file_count} 个文件）",
        )
        db.add(log)
        await db.commit()

        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")

        def cleanup():
            try:
                os.unlink(tmp_zip_path)
                os.unlink(tmp_db_path)
                os.rmdir(tmp_dir)
            except OSError:
                pass

        return FileResponse(
            tmp_zip_path,
            media_type="application/zip",
            filename=f"ai_creative_backup_{timestamp}.zip",
            background=cleanup,
        )
    except Exception:
        try:
            os.unlink(tmp_zip_path)
            os.unlink(tmp_db_path)
            os.rmdir(tmp_dir)
        except OSError:
            pass
        raise


@router.post("/database/import", response_model=MessageResponse)
async def import_database(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="文件名不能为空")

    is_zip = file.filename.endswith(".zip")
    is_db = file.filename.endswith(".db")
    if not is_zip and not is_db:
        raise HTTPException(status_code=400, detail="仅支持 .zip 或 .db 格式的备份文件")

    content = await file.read()
    max_size = 2 * 1024 * 1024 * 1024 if is_zip else 100 * 1024 * 1024
    if len(content) > max_size:
        raise HTTPException(status_code=400, detail="备份文件大小超出限制")

    with tempfile.NamedTemporaryFile(suffix=".zip" if is_zip else ".db", delete=False) as tmp:
        tmp.write(content)
        tmp_path = tmp.name

    tmp_extract_dir = None

    try:
        if is_zip:
            tmp_extract_dir = tempfile.mkdtemp()
            try:
                with zipfile.ZipFile(tmp_path, "r") as zf:
                    zf.extractall(tmp_extract_dir)
            except zipfile.BadZipFile:
                raise HTTPException(status_code=400, detail="ZIP 文件损坏或格式不正确")

            db_file_path = os.path.join(tmp_extract_dir, "database.db")
            if not os.path.exists(db_file_path):
                raise HTTPException(status_code=400, detail="ZIP 中未找到 database.db，不是有效的备份文件")
            src_db_path = db_file_path
        else:
            src_db_path = tmp_path

        src_conn = _sqlite3.connect(src_db_path)
        src_tables = [row[0] for row in src_conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        required = {"users", "ai_models", "generations"}
        if not required.issubset(set(src_tables)):
            src_conn.close()
            raise HTTPException(status_code=400, detail="备份文件格式不正确，缺少必要的数据表")
        src_conn.close()

        db_url = settings.DATABASE_URL
        db_path = db_url.replace("sqlite+aiosqlite:///", "")
        if db_path.startswith("./"):
            db_path = db_path[2:]
        backup_path = db_path + ".pre_import_backup"

        try:
            if os.path.exists(db_path):
                shutil.copy2(db_path, backup_path)

            dest_conn = _sqlite3.connect(db_path)
            src_conn = _sqlite3.connect(src_db_path)
            src_conn.backup(dest_conn)
            src_conn.close()
            dest_conn.close()

            if is_zip and tmp_extract_dir:
                upload_dir = os.path.realpath(settings.UPLOAD_DIR)
                restored_count = 0
                for subdir in ("images", "videos"):
                    src_sub = os.path.join(tmp_extract_dir, "uploads", subdir)
                    if not os.path.isdir(src_sub):
                        continue
                    dst_sub = os.path.join(upload_dir, subdir)
                    os.makedirs(dst_sub, exist_ok=True)
                    for fname in os.listdir(src_sub):
                        src_file = os.path.join(src_sub, fname)
                        dst_file = os.path.join(dst_sub, fname)
                        if os.path.isfile(src_file):
                            shutil.copy2(src_file, dst_file)
                            restored_count += 1

            from app.database import init_db
            await init_db()

            detail_msg = f"导入数据库备份: {file.filename}"
            if is_zip:
                detail_msg += f"（含 {restored_count} 个文件）"

            log = AdminAuditLog(
                admin_id=current_user["sub"], action="import_database",
                target_type="database", target_id="all", detail=detail_msg,
            )
            db.add(log)
            await db.commit()

            return MessageResponse(message="数据库及文件已恢复，请重启服务以生效")
        except Exception as e:
            if os.path.exists(backup_path):
                shutil.copy2(backup_path, db_path)
            raise HTTPException(status_code=500, detail=f"导入失败: {str(e)}")
        finally:
            if os.path.exists(backup_path):
                os.unlink(backup_path)
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        if tmp_extract_dir:
            shutil.rmtree(tmp_extract_dir, ignore_errors=True)


# ============ 工作流管理 ============

@router.get("/workflows")
async def list_all_workflows(
    page: int = 1,
    page_size: int = 20,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(select(func.count()).select_from(WorkflowTemplate))
    total = count_result.scalar() or 0

    result = await db.execute(
        select(WorkflowTemplate, WorkflowPricing, User)
        .outerjoin(WorkflowPricing, WorkflowTemplate.id == WorkflowPricing.template_id)
        .join(User, WorkflowTemplate.user_id == User.id)
        .order_by(WorkflowTemplate.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = []
    for wf, pricing, creator in rows:
        form_schema = json.loads(wf.form_schema) if wf.form_schema else []
        items.append({
            "id": wf.id, "user_id": wf.user_id, "creator_name": creator.username or creator.email,
            "name": wf.name, "description": wf.description, "cover_image": wf.cover_image,
            "workflow_json": json.loads(wf.workflow_json) if isinstance(wf.workflow_json, str) else wf.workflow_json,
            "form_schema": form_schema,
            "input_nodes": json.loads(wf.input_nodes) if wf.input_nodes else {},
            "output_nodes": json.loads(wf.output_nodes) if wf.output_nodes else {},
            "is_public": wf.is_public, "status": wf.status, "run_count": wf.run_count,
            "credits_per_run": pricing.credits_per_run if pricing else 1,
            "created_at": to_utc_iso(wf.created_at),
            "updated_at": to_utc_iso(wf.updated_at),
        })

    return PaginatedResponse(
        items=items, total=total, page=page, page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


@router.put("/workflows/{workflow_id}/status")
async def update_workflow_status(
    workflow_id: str,
    request: WorkflowStatusUpdate,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(WorkflowTemplate).where(WorkflowTemplate.id == workflow_id))
    workflow = result.scalar_one_or_none()
    if not workflow:
        raise HTTPException(status_code=404, detail="工作流不存在")

    new_status = request.status

    workflow.status = new_status
    if new_status == "approved":
        workflow.is_public = True

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="update_workflow_status",
        target_type="workflow", target_id=workflow_id, detail=f"状态改为 {new_status}",
    )
    db.add(log)
    await db.commit()
    return {"message": "状态更新成功"}


@router.delete("/workflows/{workflow_id}")
async def delete_workflow_admin(
    workflow_id: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(WorkflowTemplate).where(WorkflowTemplate.id == workflow_id))
    workflow = result.scalar_one_or_none()
    if not workflow:
        raise HTTPException(status_code=404, detail="工作流不存在")

    pricing_result = await db.execute(select(WorkflowPricing).where(WorkflowPricing.template_id == workflow_id))
    for pricing in pricing_result.scalars().all():
        await db.delete(pricing)

    perm_result = await db.execute(select(WorkflowPermission).where(WorkflowPermission.workflow_id == workflow_id))
    for perm in perm_result.scalars().all():
        await db.delete(perm)

    await db.delete(workflow)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="delete_workflow",
        target_type="workflow", target_id=workflow_id, detail=f"删除工作流: {workflow.name}",
    )
    db.add(log)
    await db.commit()
    return {"message": "删除成功"}


@router.put("/workflows/{workflow_id}/pricing")
async def update_workflow_pricing(
    workflow_id: str,
    request: dict,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    credits_per_run = request.get("credits_per_run", 1)
    if not isinstance(credits_per_run, (int, float)) or credits_per_run < 0:
        raise HTTPException(status_code=400, detail="积分必须为非负数")
    if credits_per_run > 10000:
        raise HTTPException(status_code=400, detail="单次运行积分不能超过10000")
    credits_per_run = int(credits_per_run)

    result = await db.execute(select(WorkflowPricing).where(WorkflowPricing.template_id == workflow_id))
    pricing = result.scalar_one_or_none()
    if pricing:
        pricing.credits_per_run = credits_per_run
    else:
        pricing = WorkflowPricing(template_id=workflow_id, credits_per_run=credits_per_run)
        db.add(pricing)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="update_pricing",
        target_type="workflow", target_id=workflow_id, detail=f"每次运行积分改为 {credits_per_run}",
    )
    db.add(log)
    await db.commit()
    return {"message": "定价更新成功", "credits_per_run": credits_per_run}


@router.post("/workflows/{workflow_id}/grant")
async def grant_workflow_to_user(
    workflow_id: str,
    request: GrantWorkflowRequest,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    target_user_id = request.user_id

    result = await db.execute(select(WorkflowTemplate).where(WorkflowTemplate.id == workflow_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="工作流不存在")

    result = await db.execute(select(User).where(User.id == target_user_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="用户不存在")

    result = await db.execute(
        select(WorkflowPermission).where(
            WorkflowPermission.workflow_id == workflow_id, WorkflowPermission.user_id == target_user_id
        )
    )
    if result.scalar_one_or_none():
        return {"message": "该用户已有此工作流权限"}

    permission = WorkflowPermission(
        workflow_id=workflow_id, user_id=target_user_id, granted_by=current_user["sub"],
    )
    db.add(permission)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="grant_workflow",
        target_type="workflow", target_id=workflow_id, detail=f"授权给用户 {target_user_id}",
    )
    db.add(log)
    await db.commit()
    return {"message": "授权成功"}


@router.delete("/workflows/{workflow_id}/grant/{user_id}")
async def revoke_workflow_from_user(
    workflow_id: str,
    user_id: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WorkflowPermission).where(
            WorkflowPermission.workflow_id == workflow_id, WorkflowPermission.user_id == user_id
        )
    )
    permission = result.scalar_one_or_none()
    if not permission:
        raise HTTPException(status_code=404, detail="权限记录不存在")

    await db.delete(permission)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="revoke_workflow",
        target_type="workflow", target_id=workflow_id, detail=f"撤销用户 {user_id} 的权限",
    )
    db.add(log)
    await db.commit()
    return {"message": "撤销成功"}


@router.get("/workflows/{workflow_id}/users")
async def list_workflow_users(
    workflow_id: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WorkflowPermission, User)
        .join(User, WorkflowPermission.user_id == User.id)
        .where(WorkflowPermission.workflow_id == workflow_id)
    )
    rows = result.all()
    return {
        "items": [
            {
                "permission_id": perm.id, "user_id": user.id,
                "email": user.email, "nickname": user.username,
                "granted_at": to_utc_iso(perm.created_at),
            }
            for perm, user in rows
        ]
    }


@router.get("/users/{user_id}/workflows")
async def list_user_workflows_admin(
    user_id: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WorkflowPermission, WorkflowTemplate)
        .join(WorkflowTemplate, WorkflowPermission.workflow_id == WorkflowTemplate.id)
        .where(WorkflowPermission.user_id == user_id)
    )
    rows = result.all()
    return {
        "items": [
            {
                "permission_id": perm.id, "workflow_id": wf.id,
                "name": wf.name, "description": wf.description,
                "status": wf.status,
                "granted_at": to_utc_iso(perm.created_at),
            }
            for perm, wf in rows
        ]
    }


# ============ ComfyUI 状态 ============

@router.get("/comfyui/status")
async def comfyui_status_admin(current_user: dict = Depends(get_current_admin)):
    from app.services.comfyui_client import comfyui_client
    try:
        stats = await comfyui_client.get_system_stats()
        return {"status": "online", "data": stats}
    except Exception as e:
        return {"status": "offline", "error": str(e)}


# ============ 系统配置 ============

ALLOWED_CONFIG_KEYS = {"comfyui_url", "ai_api_base_url", "ai_api_key", "welcome_credits", "ai_api_base_url_backup", "ai_api_key_backup"}

SENSITIVE_CONFIG_KEYS = {"ai_api_key", "ai_api_key_backup"}


@router.get("/config/{key}")
async def get_config(
    key: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    if key not in ALLOWED_CONFIG_KEYS:
        raise HTTPException(status_code=400, detail="不支持的配置项")

    result = await db.execute(select(SystemConfig).where(SystemConfig.key == key))
    config = result.scalar_one_or_none()
    if config:
        display_value = config.value
        if key in SENSITIVE_CONFIG_KEYS and config.value:
            try:
                parts = config.value.split(":")
                if len(parts) == 2:
                    plain = decrypt_api_key(parts[0], parts[1])
                    display_value = mask_api_key(plain)
                else:
                    display_value = mask_api_key(config.value)
            except Exception:
                display_value = "****"
        return {"key": config.key, "value": display_value}
    return {"key": key, "value": None}


@router.put("/config/{key}")
async def set_config(
    key: str,
    request: SystemConfigUpdate,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    if key not in ALLOWED_CONFIG_KEYS:
        raise HTTPException(status_code=400, detail="不支持的配置项")

    value = (request.value or "").strip()

    if key == "comfyui_url" and value:
        import ipaddress
        from urllib.parse import urlparse

        if not re.match(r"^https?://[a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=]+$", value):
            raise HTTPException(status_code=400, detail="请输入有效的 HTTP/HTTPS 地址")

        parsed = urlparse(value)
        hostname = parsed.hostname
        if hostname:
            try:
                ip = ipaddress.ip_address(hostname)
                if not (ip.is_loopback or ip.is_private or ip.is_link_local or ip.is_reserved):
                    raise HTTPException(status_code=400, detail="ComfyUI 地址仅允许内网/本地地址")
            except ValueError:
                if hostname not in ("localhost", "host.docker.internal"):
                    if not all(part.isalnum() or part == '-' or part == '.' for part in hostname.split('.')):
                        raise HTTPException(status_code=400, detail="主机名格式无效")

    if key == "ai_api_base_url" and value:
        if not re.match(r"^https?://[a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=]+$", value):
            raise HTTPException(status_code=400, detail="请输入有效的 HTTP/HTTPS 地址")
        value = value.rstrip("/")

    if key == "ai_api_key" and value:
        encrypted_key, iv = encrypt_api_key(value)
        value = f"{encrypted_key}:{iv}"

    if key == "ai_api_base_url_backup" and value:
        if not re.match(r"^https?://[a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=]+$", value):
            raise HTTPException(status_code=400, detail="请输入有效的 HTTP/HTTPS 地址")
        value = value.rstrip("/")

    if key == "ai_api_key_backup" and value:
        encrypted_key, iv = encrypt_api_key(value)
        value = f"{encrypted_key}:{iv}"

    if key == "welcome_credits":
        try:
            credits = int(value)
            if credits < 0:
                raise HTTPException(status_code=400, detail="赠送积分不能为负数")
            value = str(credits)
        except ValueError:
            raise HTTPException(status_code=400, detail="请输入有效的整数")

    result = await db.execute(select(SystemConfig).where(SystemConfig.key == key))
    config = result.scalar_one_or_none()
    if config:
        config.value = value
    else:
        config = SystemConfig(key=key, value=value)
        db.add(config)

    if key == "comfyui_url":
        from app.services.comfyui_client import comfyui_client
        comfyui_client.set_url(value)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="update_config",
        target_type="system", target_id=key, detail=f"配置 {key} 已更新",
    )
    db.add(log)
    await db.commit()

    display_value = value
    if key in SENSITIVE_CONFIG_KEYS and value:
        try:
            parts = value.split(":")
            if len(parts) == 2:
                plain = decrypt_api_key(parts[0], parts[1])
                display_value = mask_api_key(plain)
        except Exception:
            display_value = "****"

    return {"key": key, "value": display_value}


# ============ 用户管理 ============

@router.get("/users", response_model=PaginatedResponse)
async def get_users(
    search: str = None,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
):
    query = select(User)
    count_query = select(func.count()).select_from(User)

    if search:
        query = query.where(
            User.username.ilike(f"%{_escape_like(search)}%", escape="\\") | User.email.ilike(f"%{_escape_like(search)}%", escape="\\")
        )
        count_query = count_query.where(
            User.username.ilike(f"%{_escape_like(search)}%", escape="\\") | User.email.ilike(f"%{_escape_like(search)}%", escape="\\")
        )

    total = (await db.execute(count_query)).scalar_one()
    offset = (page - 1) * page_size
    query = query.order_by(User.created_at.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    users = result.scalars().all()

    return PaginatedResponse(
        items=[UserProfile.model_validate(u) for u in users],
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


@router.put("/users/{user_id}", response_model=MessageResponse)
async def update_user(
    user_id: str,
    request: AdminUpdateUserRequest,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    if request.username:
        existing = await db.execute(select(User).where(User.username == request.username, User.id != user_id))
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="用户名已存在")
        user.username = request.username

    if request.email:
        existing = await db.execute(select(User).where(User.email == request.email, User.id != user_id))
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="邮箱已存在")
        user.email = request.email

    if request.password:
        from app.utils.auth import hash_password
        user.password_hash = hash_password(request.password)

    if request.status:
        user.status = UserStatus(request.status)
    if request.role:
        user.role = UserRole(request.role)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="update_user",
        target_type="user", target_id=user_id, detail=f"更新用户信息",
    )
    db.add(log)
    await db.commit()
    return MessageResponse(message="用户信息已更新")


@router.post("/users/{user_id}/reset-password", response_model=MessageResponse)
async def reset_user_password(
    user_id: str,
    request: dict,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    new_password = request.get("new_password")
    if not new_password or len(new_password) < 8:
        raise HTTPException(status_code=400, detail="密码长度至少8个字符")
    if not re.search(r"[a-zA-Z]", new_password) or not re.search(r"\d", new_password):
        raise HTTPException(status_code=400, detail="密码需包含字母和数字")

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    from app.utils.auth import hash_password
    user.password_hash = hash_password(new_password)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="reset_password",
        target_type="user", target_id=user_id, detail=f"重置用户 {user.username} 的密码",
    )
    db.add(log)
    await db.commit()
    return MessageResponse(message="密码已重置")


@router.delete("/users/{user_id}", response_model=MessageResponse)
async def delete_user(
    user_id: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    if user_id == current_user["sub"]:
        raise HTTPException(status_code=400, detail="不能删除自己的账号")

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    if user.role == UserRole.admin.value:
        admin_count = (await db.execute(
            select(func.count()).select_from(User).where(User.role == UserRole.admin.value)
        )).scalar_one()
        if admin_count <= 1:
            raise HTTPException(status_code=400, detail="系统至少需要保留一个管理员账号")

    from app.services.storage_service import delete_local_file

    gen_stmt = select(Generation).where(Generation.user_id == user_id)
    gen_result = await db.execute(gen_stmt)
    for gen in gen_result.scalars().all():
        if gen.result_url:
            delete_local_file(gen.result_url)
        if gen.result_urls:
            for url in gen.result_urls:
                delete_local_file(url)
        await db.delete(gen)

    credit_log_stmt = select(CreditLog).where(CreditLog.user_id == user_id)
    credit_log_result = await db.execute(credit_log_stmt)
    for cl in credit_log_result.scalars().all():
        await db.delete(cl)

    # 清理邀请码中对被删除用户的引用
    invite_stmt = select(InviteCode).where(InviteCode.used_by == user_id)
    invite_result = await db.execute(invite_stmt)
    for invite in invite_result.scalars().all():
        invite.used_by = None

    from app.models import WorkflowPermission, WorkflowPricing, WorkflowTemplate, WorkflowRun
    perm_stmt = select(WorkflowPermission).where(WorkflowPermission.user_id == user_id)
    perm_result = await db.execute(perm_stmt)
    for perm in perm_result.scalars().all():
        await db.delete(perm)

    run_stmt = select(WorkflowRun).where(WorkflowRun.user_id == user_id)
    run_result = await db.execute(run_stmt)
    for run in run_result.scalars().all():
        await db.delete(run)

    wf_stmt = select(WorkflowTemplate).where(WorkflowTemplate.user_id == user_id)
    wf_result = await db.execute(wf_stmt)
    for wf in wf_result.scalars().all():
        pricing_stmt = select(WorkflowPricing).where(WorkflowPricing.template_id == wf.id)
        for pricing in (await db.execute(pricing_stmt)).scalars().all():
            await db.delete(pricing)
        wf_perm_stmt = select(WorkflowPermission).where(WorkflowPermission.workflow_id == wf.id)
        for wf_perm in (await db.execute(wf_perm_stmt)).scalars().all():
            await db.delete(wf_perm)
        await db.delete(wf)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="delete_user",
        target_type="user", target_id=user_id, detail=f"删除用户 {user.username}",
    )
    db.add(log)
    await db.delete(user)
    await db.commit()
    return MessageResponse(message="用户已删除")


# ============ 模型管理 ============

@router.get("/models", response_model=list[ModelListItem])
async def get_models(db: AsyncSession = Depends(get_db)):
    stmt = select(AIModel).order_by(AIModel.sort_order, AIModel.created_at)
    result = await db.execute(stmt)
    models = result.scalars().all()
    return [ModelListItem.model_validate(m) for m in models]


@router.post("/models", response_model=ModelParamsResponse)
async def create_model(request: AdminCreateModelRequest, db: AsyncSession = Depends(get_db)):
    model = AIModel(
        id=str(uuid.uuid4()),
        name=request.name,
        provider=request.provider,
        type=request.type,
        description=request.description,
        icon_url=request.icon_url,
        base_cost=request.base_cost,
        config=request.config,
        sort_order=request.sort_order,
    )
    db.add(model)
    await db.commit()
    await db.refresh(model)
    return model


@router.put("/models/{model_id}", response_model=ModelParamsResponse)
async def update_model(
    model_id: str,
    request: AdminUpdateModelRequest,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(AIModel).where(AIModel.id == model_id)
    result = await db.execute(stmt)
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")

    if request.name is not None:
        model.name = request.name
    if request.description is not None:
        model.description = request.description
    if request.icon_url is not None:
        model.icon_url = request.icon_url
    if request.base_cost is not None:
        model.base_cost = request.base_cost
    if request.config is not None:
        model.config = request.config
    if request.is_active is not None:
        model.is_active = request.is_active
    if request.sort_order is not None:
        model.sort_order = request.sort_order

    await db.commit()
    await db.refresh(model)
    return model


@router.delete("/models/{model_id}", response_model=MessageResponse)
async def delete_model(
    model_id: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(AIModel).where(AIModel.id == model_id)
    result = await db.execute(stmt)
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="delete_model",
        target_type="model", target_id=model_id, detail=f"删除模型: {model.name}",
    )
    db.add(log)
    await db.delete(model)
    await db.commit()
    return MessageResponse(message="模型已删除")


# ============ API Key 管理 ============

@router.get("/api-keys")
async def get_api_keys(db: AsyncSession = Depends(get_db)):
    stmt = select(ApiKey, AIModel.name).join(AIModel, ApiKey.model_id == AIModel.id).order_by(ApiKey.created_at)
    result = await db.execute(stmt)
    rows = result.all()

    keys = []
    for api_key, model_name in rows:
        try:
            plain_key = decrypt_api_key(api_key.encrypted_key, api_key.iv)
            masked = mask_api_key(plain_key)
        except Exception:
            masked = "****"
        keys.append({
            "id": api_key.id,
            "model_id": api_key.model_id,
            "model_name": model_name,
            "masked_key": masked,
            "is_active": api_key.is_active,
            "created_at": to_utc_iso(api_key.created_at),
        })
    return keys


@router.post("/api-keys", response_model=MessageResponse)
async def create_api_key(
    request: AdminCreateApiKeyRequest,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(AIModel).where(AIModel.id == request.model_id)
    result = await db.execute(stmt)
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")

    encrypted_key, iv = encrypt_api_key(request.api_key)
    api_key = ApiKey(
        id=str(uuid.uuid4()),
        model_id=request.model_id,
        encrypted_key=encrypted_key,
        iv=iv,
    )
    db.add(api_key)

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="create_api_key",
        target_type="api_key", target_id=api_key.id, detail=f"为模型 {model.name} 添加 API Key",
    )
    db.add(log)
    await db.commit()
    return MessageResponse(message="API Key 已添加")


@router.put("/api-keys/{key_id}", response_model=MessageResponse)
async def update_api_key(
    key_id: str,
    request: AdminCreateApiKeyRequest,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(ApiKey).where(ApiKey.id == key_id)
    result = await db.execute(stmt)
    api_key = result.scalar_one_or_none()
    if not api_key:
        raise HTTPException(status_code=404, detail="API Key 不存在")

    encrypted_key, iv = encrypt_api_key(request.api_key)
    api_key.encrypted_key = encrypted_key
    api_key.iv = iv
    api_key.model_id = request.model_id

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="update_api_key",
        target_type="api_key", target_id=key_id, detail="更新 API Key",
    )
    db.add(log)
    await db.commit()
    return MessageResponse(message="API Key 已更新")


@router.delete("/api-keys/{key_id}", response_model=MessageResponse)
async def delete_api_key(
    key_id: str,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(ApiKey).where(ApiKey.id == key_id)
    result = await db.execute(stmt)
    api_key = result.scalar_one_or_none()
    if not api_key:
        raise HTTPException(status_code=404, detail="API Key 不存在")

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="delete_api_key",
        target_type="api_key", target_id=key_id, detail="删除 API Key",
    )
    db.add(log)
    await db.delete(api_key)
    await db.commit()
    return MessageResponse(message="API Key 已删除")


@router.put("/api-keys/{key_id}/status", response_model=MessageResponse)
async def toggle_api_key_status(
    key_id: str,
    request: AdminToggleApiKeyRequest,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(ApiKey).where(ApiKey.id == key_id)
    result = await db.execute(stmt)
    api_key = result.scalar_one_or_none()
    if not api_key:
        raise HTTPException(status_code=404, detail="API Key 不存在")

    if request.is_active is not None:
        api_key.is_active = request.is_active

    log = AdminAuditLog(
        admin_id=current_user["sub"], action="toggle_api_key_status",
        target_type="api_key", target_id=key_id, detail=f"切换状态为 {'启用' if request.is_active else '禁用'}",
    )
    db.add(log)
    await db.commit()
    return MessageResponse(message="API Key 状态已更新")


# ============ 积分管理 ============

@router.post("/credits/recharge", response_model=MessageResponse)
async def recharge_credits(
    request: AdminRechargeRequest,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    if not request.username and not request.user_id:
        raise HTTPException(status_code=400, detail="请提供 user_id 或 username")

    if request.username:
        stmt = select(User).where(User.username == request.username)
    else:
        stmt = select(User).where(User.id == request.user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    operator_id = current_user["sub"]
    await CreditService.add_credits(
        db, user.id, request.amount,
        operator_id=operator_id,
        remark=request.remark or f"管理员手动充值 {request.amount} 积分",
    )
    await db.commit()
    return MessageResponse(message=f"已为用户 {user.username} 充值 {request.amount} 积分")


@router.get("/credits/logs", response_model=PaginatedResponse)
async def get_credit_logs(
    user_id: str = None,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
):
    query = select(CreditLog)
    count_query = select(func.count()).select_from(CreditLog)

    if user_id:
        query = query.where(CreditLog.user_id == user_id)
        count_query = count_query.where(CreditLog.user_id == user_id)

    total = (await db.execute(count_query)).scalar_one()
    offset = (page - 1) * page_size
    query = query.order_by(CreditLog.created_at.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    logs = result.scalars().all()

    user_ids = list(set(log.user_id for log in logs))
    user_map = {}
    if user_ids:
        user_result = await db.execute(select(User.id, User.username).where(User.id.in_(user_ids)))
        user_map = dict(user_result.all())

    items = []
    for log in logs:
        item = CreditLogResponse.model_validate(log)
        item.username = user_map.get(log.user_id, "未知")
        items.append(item)

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


# ============ 邀请码管理 ============

@router.post("/invite-codes", response_model=list[InviteCodeResponse])
async def generate_invite_codes(
    request: AdminGenerateInviteCodeRequest,
    current_user: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    codes = []
    for _ in range(request.count):
        code_str = secrets.token_urlsafe(8).replace("-", "").replace("_", "").upper()[:8]
        invite_code = InviteCode(
            id=str(uuid.uuid4()),
            code=code_str,
            status=InviteCodeStatus.unused.value,
            created_by=current_user["sub"],
        )
        db.add(invite_code)
        codes.append(invite_code)
    await db.commit()
    for c in codes:
        await db.refresh(c)
    return [InviteCodeResponse.model_validate(c) for c in codes]


@router.get("/invite-codes", response_model=PaginatedResponse)
async def get_invite_codes(
    status: str = None,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db),
):
    query = select(InviteCode)
    count_query = select(func.count()).select_from(InviteCode)

    if status:
        query = query.where(InviteCode.status == status)
        count_query = count_query.where(InviteCode.status == status)

    total = (await db.execute(count_query)).scalar_one()
    offset = (page - 1) * page_size
    query = query.order_by(InviteCode.created_at.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    codes = result.scalars().all()

    user_ids = [c.used_by for c in codes if c.used_by]
    user_map = {}
    if user_ids:
        user_result = await db.execute(select(User.id, User.username).where(User.id.in_(user_ids)))
        user_map = dict(user_result.all())

    items = []
    for c in codes:
        item = InviteCodeResponse.model_validate(c)
        if c.used_by and c.used_by in user_map:
            item.used_by = user_map[c.used_by]
        items.append(item)

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )
