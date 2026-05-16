import base64
import os
import logging
from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.http_client import get_shared_client
from app.config import settings

logger = logging.getLogger(__name__)


class DoubaoVideoProvider(BaseAIProvider):
    """Google Veo 视频生成适配器

    API 接口:
    - 文生视频: POST /v2/videos/generations
      参数: prompt, model, aspect_ratio, enhance_prompt, enable_upsample
    - 图生视频: POST /v2/videos/generations
      参数: prompt, model, images[url/base64], aspect_ratio, enhance_prompt
    - 查询任务: GET /v2/videos/generations/{task_id}
      状态: NOT_START, IN_PROGRESS, SUCCESS, FAILURE
      成功时: data.output 为视频URL
    """

    async def generate(self, params: dict, api_key: str, base_url: str) -> dict:
        payload = {
            "model": self.model_id,
            "prompt": params.get("prompt", ""),
        }

        enhance_prompt = params.get("enhance_prompt")
        if enhance_prompt is not None:
            payload["enhance_prompt"] = bool(enhance_prompt)

        if params.get("aspect_ratio"):
            payload["aspect_ratio"] = params["aspect_ratio"]
        if params.get("enable_upsample"):
            payload["enable_upsample"] = True

        images = params.get("images", [])
        if images:
            resolved = []
            for img in images:
                resolved.append(await self._resolve_image(img))
            payload["images"] = resolved

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        }

        client = get_shared_client()
        response = await client.post(
            f"{base_url}/v2/videos/generations",
            json=payload,
            headers=headers,
            timeout=60.0,
        )
        if response.status_code != 200:
            error_detail = response.text
            logger.error(f"Veo 视频生成API错误: status={response.status_code}, body={error_detail}, payload={payload}")
            raise ValueError(f"Veo 视频生成API返回错误({response.status_code}): {error_detail}")
        data = response.json()

        task_id = data.get("task_id") or data.get("id")
        if not task_id:
            raise ValueError(f"Veo 视频任务提交失败：未返回任务ID，响应: {data}")

        return {"task_id": task_id}

    @staticmethod
    async def _resolve_image(url: str) -> str:
        if url.startswith("data:"):
            return url

        local_path = DoubaoVideoProvider._extract_local_path(url)
        if local_path:
            return await DoubaoVideoProvider._local_path_to_base64(local_path)

        return url

    @staticmethod
    def _extract_local_path(url: str) -> str | None:
        prefix = "/api/v1/upload/files/"
        if url.startswith(prefix):
            return url[len(prefix):]
        if url.startswith(("http://", "https://")):
            from urllib.parse import urlparse
            parsed = urlparse(url)
            if parsed.path.startswith(prefix):
                return parsed.path[len(prefix):]
        return None

    @staticmethod
    async def _local_path_to_base64(relative_path: str) -> str:
        parts = relative_path.split("/", 1)
        if len(parts) != 2:
            return relative_path

        subdir, filename = parts
        filepath = os.path.join(settings.UPLOAD_DIR, subdir, filename)
        filepath = os.path.realpath(filepath)

        allowed_dir = os.path.realpath(os.path.join(settings.UPLOAD_DIR, subdir))
        if not filepath.startswith(allowed_dir + os.sep) and filepath != allowed_dir:
            return relative_path

        if not os.path.exists(filepath):
            return relative_path

        import aiofiles
        async with aiofiles.open(filepath, "rb") as f:
            content = await f.read()

        ext = os.path.splitext(filename)[1].lower()
        mime_map = {
            ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
            ".webp": "image/webp", ".bmp": "image/bmp", ".gif": "image/gif",
            ".mp4": "video/mp4", ".mov": "video/quicktime",
            ".avi": "video/x-msvideo", ".webm": "video/webm",
        }
        content_type = mime_map.get(ext, "application/octet-stream")
        b64 = base64.b64encode(content).decode("utf-8")
        return f"data:{content_type};base64,{b64}"

    async def check_status(self, task_id: str, api_key: str, base_url: str) -> dict:
        headers = {"Authorization": f"Bearer {api_key}"}

        client = get_shared_client()
        response = await client.get(
            f"{base_url}/v2/videos/generations/{task_id}",
            headers=headers,
            timeout=30.0,
        )
        if response.status_code != 200:
            error_detail = response.text
            logger.error(f"Veo 视频状态查询API错误: status={response.status_code}, body={error_detail}, task_id={task_id}")
            raise ValueError(f"Veo 视频状态查询API返回错误({response.status_code}): {error_detail}")
        data = response.json()

        raw_status = data.get("status", "")
        status_map = {
            "NOT_START": "pending",
            "QUEUED": "pending",
            "IN_PROGRESS": "processing",
            "PROCESSING": "processing",
            "SUCCESS": "completed",
            "COMPLETED": "completed",
            "FAILURE": "failed",
            "FAILED": "failed",
        }
        status = status_map.get(raw_status, "processing")

        result = {
            "task_id": task_id,
            "status": status,
        }

        if status == "completed":
            video_url = None

            output = data.get("data", {}).get("output")
            if isinstance(output, str) and output:
                video_url = output.strip()

            if not video_url:
                data_field = data.get("data", {})
                for key in ("video_url", "url"):
                    raw = data_field.get(key)
                    if isinstance(raw, str) and raw:
                        video_url = raw.strip()
                        break

            result["video_url"] = video_url

            metadata = {}
            data_field = data.get("data", {})
            for meta_key in ("duration", "framespersecond", "last_frame_url", "ratio", "resolution", "seed", "usage"):
                val = data_field.get(meta_key)
                if val is not None:
                    metadata[meta_key] = val
            if metadata:
                result["metadata"] = metadata

        elif status == "failed":
            error = data.get("fail_reason") or data.get("error")
            if isinstance(error, dict):
                error = error.get("message", "生成失败")
            if not error:
                error = "生成失败"
            result["error"] = error

        return result
