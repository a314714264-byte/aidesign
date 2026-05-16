import asyncio
import logging
import os
import base64
from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.http_client import get_shared_client
from app.config import settings

logger = logging.getLogger(__name__)


class SeedanceVideoProvider(BaseAIProvider):
    """sdols 统一格式视频生成适配器

    API 接口:
    - 文生视频/参考生视频: POST /v2/videos/generations
      参数: prompt, model, duration, resolution, ratio, seed, watermark, images, videos, audios
      images/videos 支持 HTTP URL 或 data URI (base64)
      返回: {"task_id": "xxx"}
    - 查询任务: GET /v2/videos/generations/{task_id}
      状态: NOT_START, IN_PROGRESS, SUCCESS, FAILURE
      成功时: data.output 为视频URL
    """

    async def generate(self, params: dict, api_key: str, base_url: str) -> dict:
        payload = {
            "model": self.model_id,
            "prompt": params.get("prompt", ""),
            "duration": int(float(params.get("duration", 5))),
        }

        resolution = params.get("resolution")
        if resolution:
            payload["resolution"] = resolution

        ratio = params.get("ratio")
        if ratio:
            payload["ratio"] = ratio

        seed = params.get("seed")
        if seed is not None and int(seed) != -1:
            payload["seed"] = int(seed)

        if params.get("watermark") is not None:
            payload["watermark"] = bool(params["watermark"])

        if params.get("return_last_frame") is not None:
            payload["return_last_frame"] = bool(params["return_last_frame"])

        if params.get("generate_audio") is not None:
            payload["generate_audio"] = bool(params["generate_audio"])

        tools = params.get("tools")
        if tools:
            payload["tools"] = tools

        images = params.get("images", [])
        if images:
            resolved = await self._resolve_media_urls(images)
            if resolved:
                payload["images"] = resolved

        videos = params.get("videos", [])
        if videos:
            resolved = await self._resolve_media_urls(videos)
            if resolved:
                payload["videos"] = resolved

        audios = params.get("audios", [])
        if audios:
            payload["audios"] = audios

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
            logger.error(f"sdols 视频生成API错误: status={response.status_code}, body={error_detail}, payload={payload}")
            raise ValueError(f"sdols 视频生成API返回错误({response.status_code}): {error_detail}")
        data = response.json()

        task_id = data.get("task_id") or data.get("id")
        if not task_id:
            raise ValueError(f"sdols 视频任务提交失败：未返回任务ID，响应: {data}")

        return {"task_id": task_id}

    async def _resolve_media_urls(self, urls: list) -> list:
        result = []
        for url in urls:
            local_path = self._extract_local_path(url)
            if local_path:
                data_uri = await self._local_path_to_data_uri(local_path)
                if data_uri:
                    result.append(data_uri)
                else:
                    result.append(url)
            else:
                result.append(url)
        return result

    async def _local_path_to_data_uri(self, relative_path: str) -> str | None:
        import aiofiles

        filepath = os.path.realpath(os.path.join(settings.UPLOAD_DIR, relative_path))
        allowed_dir = os.path.realpath(settings.UPLOAD_DIR)
        if not (filepath.startswith(allowed_dir + os.sep) and os.path.exists(filepath)):
            return None

        ext = os.path.splitext(filepath)[1].lower()
        mime_map = {
            ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
            ".webp": "image/webp", ".gif": "image/gif", ".bmp": "image/bmp",
            ".mp4": "video/mp4", ".mov": "video/quicktime", ".avi": "video/x-msvideo",
            ".webm": "video/webm",
        }
        content_type = mime_map.get(ext, "application/octet-stream")

        async with aiofiles.open(filepath, "rb") as f:
            file_bytes = await f.read()

        b64 = base64.b64encode(file_bytes).decode("utf-8")
        return f"data:{content_type};base64,{b64}"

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
            logger.error(f"sdols 视频状态查询API错误: status={response.status_code}, body={error_detail}, task_id={task_id}")
            raise ValueError(f"视频状态查询API返回错误({response.status_code}): {error_detail}")
        data = response.json()

        raw_status = data.get("status", "")
        status_map = {
            "NOT_START": "pending",
            "IN_PROGRESS": "processing",
            "SUCCESS": "completed",
            "FAILURE": "failed",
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
