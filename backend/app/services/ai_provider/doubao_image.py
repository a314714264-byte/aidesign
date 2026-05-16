import base64
import os
from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.http_client import get_shared_client
from app.config import settings


class DoubaoImageProvider(BaseAIProvider):

    async def generate(self, params: dict, api_key: str, base_url: str) -> dict:
        images = params.get("images")

        if images and self._use_generations_with_images():
            return await self._text2img(params, api_key, base_url)
        if images:
            return await self._img2img(params, api_key, base_url)
        return await self._text2img(params, api_key, base_url)

    def _use_generations_with_images(self) -> bool:
        return self.model_id.startswith("gpt-image")

    async def _text2img(self, params: dict, api_key: str, base_url: str) -> dict:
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

        images = params.get("images")
        if images and self._use_generations_with_images():
            image_list = []
            for img_url in images:
                data_uri = await self._url_to_data_uri(img_url)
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
            timeout=120.0,
        )
        if response.status_code >= 400:
            error_detail = ""
            try:
                error_detail = response.text
            except Exception:
                pass
            raise Exception(
                f"图片生成 API 错误 (HTTP {response.status_code}): {error_detail[:500]}"
            )
        data = response.json()

        return self._parse_response(data)

    async def _img2img(self, params: dict, api_key: str, base_url: str) -> dict:
        images = params.get("images", [])
        prompt = params.get("prompt", "")

        files = []
        for i, img_url in enumerate(images):
            img_bytes = await self._url_to_bytes(img_url)
            files.append(("image", (f"image_{i}.png", img_bytes, "image/png")))

        files.append(("prompt", (None, prompt.encode("utf-8"), "text/plain; charset=utf-8")))
        files.append(("model", (None, self.model_id.encode("utf-8"), "text/plain; charset=utf-8")))

        for k, v in params.items():
            if k in ("images", "prompt", "negative_prompt") or v is None:
                continue
            files.append((k, (None, str(v).encode("utf-8"), "text/plain; charset=utf-8")))

        headers = {
            "Authorization": f"Bearer {api_key}",
        }

        client = get_shared_client()
        response = await client.post(
            f"{base_url}/v1/images/edits",
            files=files,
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
                f"图片编辑 API 错误 (HTTP {response.status_code}): {error_detail[:500]}"
            )
        data = response.json()

        return self._parse_response(data)

    async def _url_to_data_uri(self, url: str) -> str | None:
        if url.startswith("data:"):
            return url

        img_bytes = await self._url_to_bytes(url)
        if not img_bytes:
            return None

        b64 = base64.b64encode(img_bytes).decode("utf-8")

        mime_type = "image/png"
        if url.lower().endswith(".jpg") or url.lower().endswith(".jpeg"):
            mime_type = "image/jpeg"
        elif url.lower().endswith(".webp"):
            mime_type = "image/webp"
        elif url.lower().endswith(".gif"):
            mime_type = "image/gif"

        return f"data:{mime_type};base64,{b64}"

    async def _url_to_bytes(self, url: str) -> bytes:
        if url.startswith("data:"):
            parts = url.split(",", 1)
            if len(parts) == 2:
                return base64.b64decode(parts[1])
            return b""

        local_path = self._extract_local_path(url)
        if local_path:
            filepath = os.path.realpath(os.path.join(settings.UPLOAD_DIR, local_path))
            allowed_dir = os.path.realpath(settings.UPLOAD_DIR)
            if filepath.startswith(allowed_dir + os.sep) and os.path.exists(filepath):
                import aiofiles
                async with aiofiles.open(filepath, "rb") as f:
                    return await f.read()

        client = get_shared_client()
        resp = await client.get(url, follow_redirects=True)
        resp.raise_for_status()
        return resp.content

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

        return {"images": image_urls, "usage": data.get("usage", {})}

    async def check_status(self, task_id: str, api_key: str, base_url: str) -> dict:
        raise NotImplementedError("图片生成为同步模式，不支持状态查询")
