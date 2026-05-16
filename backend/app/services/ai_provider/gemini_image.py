import base64
import os
from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.http_client import get_shared_client
from app.config import settings


class GeminiImageProvider(BaseAIProvider):

    async def generate(self, params: dict, api_key: str, base_url: str) -> dict:
        images = params.get("images")

        payload = {
            "model": self.model_id,
            "prompt": params.get("prompt", ""),
        }

        if params.get("response_format"):
            payload["response_format"] = params["response_format"]

        aspect_ratio = params.get("aspect_ratio")
        if aspect_ratio:
            payload["aspect_ratio"] = aspect_ratio

        image_size = params.get("image_size")
        if image_size:
            payload["image_size"] = image_size

        if images:
            image_list = []
            for img_url in images:
                local_path = self._extract_local_path(img_url)
                if local_path:
                    b64 = await self._local_path_to_data_uri(local_path)
                    if b64:
                        image_list.append(b64)
                        continue
                image_list.append(img_url)
            if image_list:
                payload["image"] = image_list

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        }

        client = get_shared_client()
        response = await client.post(
            f"{base_url}/v1/images/generations",
            json=payload,
            headers=headers,
            timeout=120.0,
        )
        if response.status_code >= 400:
            error_detail = ""
            try:
                error_detail = response.text
            except Exception:
                pass
            raise Exception(
                f"Gemini 图片生成 API 错误 (HTTP {response.status_code}): {error_detail}"
            )
        data = response.json()

        return self._parse_response(data)

    async def _local_path_to_data_uri(self, relative_path: str) -> str | None:
        filepath = os.path.realpath(os.path.join(settings.UPLOAD_DIR, relative_path))
        allowed_dir = os.path.realpath(settings.UPLOAD_DIR)
        if not (filepath.startswith(allowed_dir + os.sep) and os.path.exists(filepath)):
            return None

        import aiofiles
        import mimetypes

        mime_type, _ = mimetypes.guess_type(filepath)
        if not mime_type:
            mime_type = "image/png"

        async with aiofiles.open(filepath, "rb") as f:
            file_bytes = await f.read()

        b64_str = base64.b64encode(file_bytes).decode("utf-8")
        return f"data:{mime_type};base64,{b64_str}"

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

    def _parse_response(self, data: dict) -> dict:
        image_urls = []
        for item in data.get("data", []):
            if item.get("url"):
                image_urls.append(item["url"])
            elif item.get("b64_json"):
                image_urls.append(f"data:image/png;base64,{item['b64_json']}")

        return {"images": image_urls, "usage": data.get("usage", {}) or data.get("meta", {}).get("usage", {})}

    async def check_status(self, task_id: str, api_key: str, base_url: str) -> dict:
        raise NotImplementedError("图片生成为同步模式，不支持状态查询")
