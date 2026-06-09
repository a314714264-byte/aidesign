import os
import base64
import logging
import httpx
from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.http_client import get_shared_client
from app.config import settings

logger = logging.getLogger(__name__)


class NewAPIVideoProvider(BaseAIProvider):
    """NewAPI 统一视频生成适配器

    视频也走 /v1/images/generations 端点，通过不同 model 名区分行为:
    - 提交任务: POST {base_url}/v1/images/generations  model=原始模型名
    - 查询状态: POST {base_url}/v1/images/generations  model="{model_name}-query"
      body 中额外传 task_id
    """

    async def generate(self, params: dict, api_key: str, base_url: str) -> dict:
        payload = {
            "model": self.model_id,
            "prompt": params.get("prompt", ""),
        }

        # 透传所有可选参数（只传非 None 值）
        optional_fields = [
            "duration", "resolution", "ratio", "seed", "watermark",
            "aspect_ratio", "enhance_prompt", "enable_upsample",
            "return_last_frame", "generate_audio", "tools",
        ]
        for field in optional_fields:
            val = params.get(field)
            if val is not None:
                if field == "duration":
                    payload[field] = int(float(val))
                elif field == "seed":
                    seed_val = int(val)
                    if seed_val != -1:
                        payload[field] = seed_val
                else:
                    payload[field] = val

        # 媒体文件处理: 转为 data URI 或保持 URL
        for media_field in ("images", "videos"):
            urls = params.get(media_field, [])
            if urls:
                resolved = await self._resolve_media_urls(urls)
                if resolved:
                    payload[media_field] = resolved

        # 音频直接透传 URL
        audios = params.get("audios", [])
        if audios:
            payload["audios"] = audios

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        }

        client = get_shared_client()
        response = await client.post(
            f"{base_url}/v1/images/generations",
            json=payload,
            headers=headers,
            timeout=httpx.Timeout(connect=30.0, read=300.0, write=300.0, pool=30.0),
        )
        if response.status_code != 200:
            error_detail = response.text[:500]
            logger.error(f"NewAPI 视频生成错误: status={response.status_code}, body={error_detail}")
            raise ValueError(f"视频生成API返回错误({response.status_code}): {error_detail}")

        data = response.json()
        task_id = data.get("task_id") or data.get("id")
        if not task_id:
            raise ValueError(f"视频任务提交失败：未返回任务ID，响应: {data}")

        return {"task_id": task_id}

    async def check_status(self, task_id: str, api_key: str, base_url: str) -> dict:
        query_model = f"{self.model_id}-query"
        payload = {
            "model": query_model,
            "task_id": task_id,
        }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        }

        client = get_shared_client()
        response = await client.post(
            f"{base_url}/v1/images/generations",
            json=payload,
            headers=headers,
            timeout=30.0,
        )
        if response.status_code != 200:
            error_detail = response.text[:500]
            logger.error(f"NewAPI 视频状态查询错误: status={response.status_code}, body={error_detail}, task_id={task_id}")
            raise ValueError(f"视频状态查询API返回错误({response.status_code}): {error_detail}")

        data = response.json()
        return self._parse_status(task_id, data)

    def _parse_status(self, task_id: str, data: dict) -> dict:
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

        result = {"task_id": task_id, "status": status}

        if status == "completed":
            video_url = self._extract_video_url(data)
            result["video_url"] = video_url

            metadata = {}
            data_field = data.get("data", {})
            if isinstance(data_field, dict):
                for key in ("duration", "framespersecond", "last_frame_url",
                           "ratio", "resolution", "seed", "usage"):
                    val = data_field.get(key)
                    if val is not None:
                        metadata[key] = val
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

    @staticmethod
    def _extract_video_url(data: dict) -> str | None:
        output = data.get("data", {}).get("output") if isinstance(data.get("data"), dict) else None
        if isinstance(output, str) and output:
            return output.strip()

        data_field = data.get("data", {})
        if isinstance(data_field, dict):
            for key in ("video_url", "url"):
                val = data_field.get(key)
                if isinstance(val, str) and val:
                    return val.strip()
        return None

    # ---- 媒体文件解析 ----

    async def _resolve_media_urls(self, urls: list) -> list:
        result = []
        for url in urls:
            local_path = self._extract_local_path(url)
            if local_path:
                data_uri = await self._local_path_to_data_uri(local_path)
                result.append(data_uri or url)
            else:
                result.append(url)
        return result

    async def _local_path_to_data_uri(self, relative_path: str) -> str | None:
        import aiofiles

        filepath = os.path.realpath(os.path.join(settings.UPLOAD_DIR, relative_path))
        allowed_dir = os.path.realpath(settings.UPLOAD_DIR)
        if not (filepath.startswith(allowed_dir + os.sep) and os.path.exists(filepath)):
            return None

        mime_type = self._guess_mime(filepath)
        async with aiofiles.open(filepath, "rb") as f:
            content = await f.read()
        b64 = base64.b64encode(content).decode("utf-8")
        return f"data:{mime_type};base64,{b64}"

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
    def _guess_mime(filepath: str) -> str:
        ext = os.path.splitext(filepath)[1].lower()
        mime_map = {
            ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
            ".webp": "image/webp", ".gif": "image/gif", ".bmp": "image/bmp",
            ".mp4": "video/mp4", ".mov": "video/quicktime",
            ".avi": "video/x-msvideo", ".webm": "video/webm",
        }
        return mime_map.get(ext, "application/octet-stream")
