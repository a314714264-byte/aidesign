import json
import asyncio
import os
import re
import math
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sse_starlette.sse import EventSourceResponse

from app.database import get_db, async_session
from app.utils.auth import get_current_user, create_sse_ticket, verify_sse_ticket
from app.utils.datetime_utils import to_utc_iso
from app.models import WorkflowRun, WorkflowTemplate
from app.services.comfyui_client import comfyui_client
from app.services.workflow_runner import workflow_runner
from app.services.workflow_credit_service import workflow_credit_service
from app.config import settings
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/workflow-runs", tags=["工作流运行记录"])


async def verify_stream_token(ticket: str = Query(None, alias="ticket")) -> dict:
    if not ticket:
        raise HTTPException(status_code=401, detail="缺少认证 Ticket")
    return {"ticket_id": ticket}


@router.post("/{run_id}/stream-ticket")
async def create_stream_ticket(
    run_id: str,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not re.match(r'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$', run_id):
        raise HTTPException(status_code=400, detail="无效的运行ID格式")
    user_id = user["sub"]
    result = await db.execute(select(WorkflowRun).where(WorkflowRun.id == run_id))
    run = result.scalar_one_or_none()
    if not run or run.user_id != user_id:
        raise HTTPException(status_code=404, detail="运行记录不存在或无权访问")
    ticket = create_sse_ticket(user_id, run_id)
    return {"ticket": ticket}


@router.get("")
async def list_runs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = user["sub"]
    count_result = await db.execute(
        select(func.count()).where(WorkflowRun.user_id == user_id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(WorkflowRun, WorkflowTemplate)
        .join(WorkflowTemplate, WorkflowRun.template_id == WorkflowTemplate.id)
        .where(WorkflowRun.user_id == user_id)
        .order_by(WorkflowRun.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = []
    for run, wf in rows:
        result_data = json.loads(run.result_data) if run.result_data else None
        input_data = json.loads(run.input_data) if run.input_data else None
        items.append({
            "id": run.id, "template_id": run.template_id, "template_name": wf.name,
            "user_id": run.user_id, "input_data": input_data, "status": run.status,
            "prompt_id": run.prompt_id, "result_data": result_data,
            "credits_consumed": run.credits_consumed, "error_message": run.error_message,
            "started_at": to_utc_iso(run.started_at),
            "completed_at": to_utc_iso(run.completed_at),
            "created_at": to_utc_iso(run.created_at),
        })

    return {
        "items": items, "total": total, "page": page, "page_size": page_size,
        "pages": math.ceil(total / page_size) if total > 0 else 0,
    }


@router.get("/{run_id}")
async def get_run(
    run_id: str,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not re.match(r'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$', run_id):
        raise HTTPException(status_code=400, detail="无效的运行ID格式")

    user_id = user["sub"]
    result = await db.execute(select(WorkflowRun).where(WorkflowRun.id == run_id))
    run = result.scalar_one_or_none()
    if not run:
        raise HTTPException(status_code=404, detail="运行记录不存在")
    if run.user_id != user_id:
        raise HTTPException(status_code=403, detail="无权访问")

    result_data = json.loads(run.result_data) if run.result_data else None
    input_data = json.loads(run.input_data) if run.input_data else None

    return {
        "id": run.id, "template_id": run.template_id, "user_id": run.user_id,
        "input_data": input_data, "status": run.status, "prompt_id": run.prompt_id,
        "result_data": result_data, "credits_consumed": run.credits_consumed,
        "error_message": run.error_message,
        "started_at": to_utc_iso(run.started_at),
        "completed_at": to_utc_iso(run.completed_at),
        "created_at": to_utc_iso(run.created_at),
    }


@router.get("/{run_id}/stream")
async def stream_run_progress(
    run_id: str,
    payload: dict = Depends(verify_stream_token),
):
    if not re.match(r'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$', run_id):
        raise HTTPException(status_code=400, detail="无效的运行ID格式")

    ticket_data = verify_sse_ticket(payload["ticket_id"], run_id)
    user_id = ticket_data["user_id"]

    async def event_generator():
        yield {"event": "message", "data": json.dumps({"type": "connected", "data": {}})}

        async with async_session() as db:
            result = await db.execute(select(WorkflowRun).where(WorkflowRun.id == run_id))
            run = result.scalar_one_or_none()
            if not run:
                yield {"event": "message", "data": json.dumps({"type": "error", "data": {"message": "运行记录不存在"}})}
                return
            if run.user_id != user_id:
                yield {"event": "message", "data": json.dumps({"type": "error", "data": {"message": "无权访问"}})}
                return

            if not run.prompt_id:
                yield {"event": "message", "data": json.dumps({"type": "waiting", "data": {}})}
                return

            prompt_id = run.prompt_id

            try:
                max_polls = 360
                poll_interval = 2.0

                for poll_count in range(max_polls):
                    try:
                        history = await comfyui_client.get_history(prompt_id)
                    except Exception:
                        history = {}

                    if prompt_id in history:
                        prompt_history = history[prompt_id]
                        status_val = prompt_history.get("status", {})

                        if status_val.get("status_str") == "error":
                            error_msg = "执行出错"
                            messages = status_val.get("messages", [])
                            if messages:
                                for msg in messages:
                                    if len(msg) >= 2 and isinstance(msg[1], dict):
                                        error_msg = msg[1].get("exception_message", str(msg[1]))
                                        break
                            await workflow_runner.mark_failed(db, run_id, error_msg)
                            await workflow_credit_service.refund(
                                db, user_id, run.credits_consumed, related_id=run_id, remark="工作流执行失败退款"
                            )
                            await db.commit()
                            yield {"event": "message", "data": json.dumps({"type": "execution_error", "data": {"message": error_msg}})}
                            return

                        result_data = await workflow_runner.fetch_results(db, run_id, prompt_id)
                        await db.commit()
                        yield {"event": "message", "data": json.dumps({"type": "execution_success", "data": result_data})}
                        return

                    if poll_count % 3 == 0:
                        yield {"event": "message", "data": json.dumps({"type": "progress", "data": {"value": poll_count, "max": max_polls}})}

                    await asyncio.sleep(poll_interval)

                await workflow_runner.mark_failed(db, run_id, "等待超时")
                await workflow_credit_service.refund(
                    db, user_id, run.credits_consumed, related_id=run_id, remark="工作流超时退款"
                )
                await db.commit()
                yield {"event": "message", "data": json.dumps({"type": "execution_error", "data": {"message": "等待超时，请查看运行历史获取结果"}})}
            except Exception as e:
                logger.error("SSE stream error: %s", str(e), exc_info=True)
                try:
                    await workflow_runner.mark_failed(db, run_id, str(e))
                    await workflow_credit_service.refund(
                        db, user_id, run.credits_consumed, related_id=run_id, remark="工作流异常退款"
                    )
                    await db.commit()
                except Exception:
                    await db.rollback()
                yield {"event": "message", "data": json.dumps({"type": "execution_error", "data": {"message": str(e)}})}

    return EventSourceResponse(event_generator())


@router.get("/results/{filename}")
async def serve_workflow_result(
    filename: str,
    current_user: dict = Depends(get_current_user),
):
    if ".." in filename or "/" in filename or "\\" in filename or "\0" in filename:
        raise HTTPException(status_code=400, detail="非法文件名")

    result_dir = os.path.realpath(os.path.join(settings.WORKFLOW_STORAGE_PATH, "results"))
    filepath = os.path.realpath(os.path.join(result_dir, filename))

    if not filepath.startswith(result_dir + os.sep) and filepath != result_dir:
        raise HTTPException(status_code=403, detail="禁止访问")

    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="文件不存在")

    ext = os.path.splitext(filename)[1].lower()
    media_types = {
        ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
        ".webp": "image/webp", ".gif": "image/gif", ".mp4": "video/mp4",
        ".webm": "video/webm",
    }
    media_type = media_types.get(ext, "application/octet-stream")

    return FileResponse(
        filepath,
        media_type=media_type,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=3600",
        },
    )
