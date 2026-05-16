import json
import os
import re
import logging
from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.services.comfyui_client import comfyui_client
from app.services.workflow_parser import workflow_parser
from app.models import WorkflowRun

logger = logging.getLogger(__name__)


class WorkflowRunner:
    async def submit_run(
        self,
        db: AsyncSession,
        run_id: str,
        workflow_json: dict,
        user_input: dict,
        form_schema: list | None = None,
    ) -> str:
        logger.info("submit_run user_input: %s", json.dumps(user_input, ensure_ascii=False, default=str)[:1000])
        injected_workflow = workflow_parser.inject_params(workflow_json, user_input, form_schema)
        logger.info("submit_run injected_workflow: %s", json.dumps(injected_workflow, ensure_ascii=False, default=str)[:2000])

        client_id = str(run_id)
        result = await comfyui_client.submit_prompt(injected_workflow, client_id)
        prompt_id = result.get("prompt_id")

        run_result = await db.execute(select(WorkflowRun).where(WorkflowRun.id == run_id))
        run = run_result.scalar_one_or_none()
        if run:
            run.prompt_id = prompt_id
            run.status = "running"
            run.started_at = datetime.now(timezone.utc)
            await db.flush()

        return prompt_id

    async def fetch_results(self, db: AsyncSession, run_id: str, prompt_id: str) -> dict:
        history = await comfyui_client.get_history(prompt_id)
        prompt_history = history.get(prompt_id, {})
        outputs = prompt_history.get("outputs", {})

        if not outputs:
            logger.warning("ComfyUI history 中无 prompt_id=%s 的输出结果", prompt_id)

        images = []
        for node_id, node_output in outputs.items():
            if "images" in node_output:
                for img_info in node_output["images"]:
                    filename = img_info["filename"]
                    subfolder = img_info.get("subfolder", "")
                    img_type = img_info.get("type", "output")

                    safe_filename = re.sub(r'[^\w\.\-]', '_', os.path.basename(filename))
                    if not safe_filename:
                        safe_filename = "output.png"

                    safe_subfolder = re.sub(r'[^\w\.\-/]', '_', subfolder)
                    if safe_subfolder.startswith('/') or '..' in safe_subfolder.split('/'):
                        safe_subfolder = ""

                    try:
                        image_data = await comfyui_client.get_image(safe_filename, safe_subfolder, img_type)
                        result_dir = os.path.join(settings.WORKFLOW_STORAGE_PATH, "results")
                        os.makedirs(result_dir, exist_ok=True)
                        local_filename = f"{run_id}_{safe_filename}"
                        local_path = os.path.join(result_dir, local_filename)

                        real_result_dir = os.path.realpath(result_dir)
                        real_local_path = os.path.realpath(local_path)
                        if not real_local_path.startswith(real_result_dir):
                            logger.warning("Path traversal detected: %s", local_path)
                            continue

                        import aiofiles
                        async with aiofiles.open(local_path, "wb") as f:
                            await f.write(image_data)
                        base_url = settings.WORKFLOW_RESULT_BASE_URL.rstrip("/")
                        image_url = f"{base_url}/{local_filename}"
                        images.append({"url": image_url, "filename": filename})
                    except Exception as e:
                        logger.warning("Failed to save image %s: %s", filename, str(e))

        result_data = {"images": images, "outputs": outputs}

        run_result = await db.execute(select(WorkflowRun).where(WorkflowRun.id == run_id))
        run = run_result.scalar_one_or_none()
        if run:
            run.result_data = json.dumps(result_data)
            if images:
                run.status = "success"
            else:
                run.status = "failed"
                run.error_message = "工作流执行完成但未生成任何结果"
            run.completed_at = datetime.now(timezone.utc)
            await db.flush()

        return result_data

    async def mark_failed(self, db: AsyncSession, run_id: str, error_message: str) -> None:
        run_result = await db.execute(select(WorkflowRun).where(WorkflowRun.id == run_id))
        run = run_result.scalar_one_or_none()
        if run:
            run.status = "failed"
            run.error_message = error_message
            run.completed_at = datetime.now(timezone.utc)
            await db.flush()


workflow_runner = WorkflowRunner()
