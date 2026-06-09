import base64
import os
import logging
import httpx
from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.http_client import get_shared_client
from app.config import settings

logger = logging.getLogger(__name__)


class NewAPIImageProvider(BaseAIProvider):
    """NewAPI 统一图片生成适配器

    通过 NewAPI 中转，兼容 OpenAI 图片生成接口格式。
    - 文生图 / 图生图(支持参考图): POST {base_url}/v1/images/generations
    - 返回格式: {"data": [{"url": "..."} | {"b64_json": "..."}]}
    """

    async def generate(self, params: dict, api_key: str, base_url: str) -> dict:
        images = params.get("images")

        payload = {
            "model": self.model_id,
            "prompt": params.get("prompt", ""),
        }

        if params.get("size"):
            payload["size"] = params["size"]
        if params.get("quality"):
            payload["quality"] = params["quality"]
        if params.get("response_format"):
            payload["response_format"] = params["response_format"]
        if params.get("aspect_ratio"):
            payload["aspect_ratio"] = params["aspect_ratio"]
        if params.get("image_size"):
            payload["image_size"] = params["image_size"]
        if params.get("seed") is not None:
            seed_val = int(params["seed"])
            if seed_val != -1:
                payload["seed"] = seed_val

        if images:
            image_list = []
            for img_url in images:
                data_uri = await self._resolve_to_data_uri(img_url)
                if data_uri:
                    image_list.append(data_uri)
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
            timeout=httpx.Timeout(
                connect=30.0,
                read=300.0,
                write=300.0,
                pool=30.0,
            ),
        )
        if response.status_code >= 400:
            error_detail = response.text[:500]
            logger.error(f"NewAPI 图片生成错误: status={response.status_code}, body={error_detail}")
            raise Exception(f"图片生成 API 错误 (HTTP {response.status_code}): {error_detail}")

        data = response.json()
        return self._parse_response(data)

    def _parse_response(self, data: dict) -> dict:
        image_urls = []
        for item in data.get("data", []):
            if item.get("url"):
                image_urls.append(item["url"])
            elif item.get("b64_json"):
                image_urls.append(f"data:image/png;base64,{item['b64_json']}")
        return {"images": image_urls, "usage": data.get("usage", {})}

    async def _resolve_to_data_uri(self, url: str) -> str | None:
        """将 URL 或本地路径解析为 data URI"""
        if url.startswith("data:"):
            return url

        local_path = self._extract_local_path(url)
        if local_path:
            return await self._local_file_to_data_uri(local_path)

        try:
            client = get_shared_client()
            resp = await client.get(url, follow_redirects=True, timeout=30.0)
            resp.raise_for_status()
            content = resp.content
            mime_type = resp.headers.get("content-type", "").split(";")[0].strip()
            if not mime_type or "application" in mime_type:
                mime_type = self._guess_mime_from_url(url)
            b64 = base64.b64encode(content).decode("utf-8")
            return f"data:{mime_type};base64,{b64}"
        except Exception as e:
            logger.warning(f"下载图片失败: {url}, error: {e}")
            return url

    async def _local_file_to_data_uri(self, relative_path: str) -> str | None:
        import aiofiles

        filepath = os.path.realpath(os.path.join(settings.UPLOAD_DIR, relative_path))
        allowed_dir = os.path.realpath(settings.UPLOAD_DIR)
        if not (filepath.startswith(allowed_dir + os.sep) and os.path.exists(filepath)):
            return None

        mime_type = self._guess_mime_from_url(filepath)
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
    def _guess_mime_from_url(url: str) -> str:
        lower = url.lower()
        if lower.endswith(".jpg") or lower.endswith(".jpeg"):
            return "image/jpeg"
        if lower.endswith(".webp"):
            return "image/webp"
        if lower.endswith(".gif"):
            return "image/gif"
        if lower.endswith(".bmp"):
            return "image/bmp"
        return "image/png"

    async def check_status(self, task_id: str, api_key: str, base_url: str) -> dict:
        raise NotImplementedError("图片生成为同步模式，不支持状态查询")
