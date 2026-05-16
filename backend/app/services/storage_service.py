import os
import uuid
import logging
import httpx
import aiofiles
from app.config import settings

logger = logging.getLogger(__name__)

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".webm"}

MAX_DATA_URI_SIZE = 50 * 1024 * 1024
MAX_DOWNLOAD_SIZE = 500 * 1024 * 1024


async def download_to_local(url: str, file_type: str = "image") -> str | None:
    if not url:
        return None

    if url.startswith("/api/v1/upload/files/"):
        return url

    try:
        if url.startswith("data:"):
            import base64 as b64mod
            parts = url.split(",", 1)
            if len(parts) != 2:
                return None
            header = parts[0]
            b64_data = parts[1]
            estimated_size = len(b64_data) * 3 // 4
            if estimated_size > MAX_DATA_URI_SIZE:
                logger.warning("data URI 过大 (%d bytes)，跳过保存", estimated_size)
                return None
            content = b64mod.b64decode(b64_data)

            mime_match = header.split(";")[0].split(":")
            mime_type = mime_match[1] if len(mime_match) > 1 else "image/png"

            ext = _guess_extension("", mime_type, file_type)
            subdir = "images" if file_type == "image" else "videos"
            filename = f"{uuid.uuid4().hex}{ext}"

            save_dir = os.path.join(settings.UPLOAD_DIR, subdir)
            os.makedirs(save_dir, exist_ok=True)

            filepath = os.path.join(save_dir, filename)
            async with aiofiles.open(filepath, "wb") as f:
                await f.write(content)

            local_url = f"/api/v1/upload/files/{subdir}/{filename}"
            logger.info("已保存 data URI 到本地: %s (%d bytes)", local_url, len(content))
            return local_url

        ext = _guess_extension(url, "", file_type)
        subdir = "images" if file_type == "image" else "videos"
        filename = f"{uuid.uuid4().hex}{ext}"

        save_dir = os.path.join(settings.UPLOAD_DIR, subdir)
        os.makedirs(save_dir, exist_ok=True)
        filepath = os.path.join(save_dir, filename)

        total_size = 0
        async with httpx.AsyncClient(follow_redirects=True, timeout=120.0) as client:
            async with client.stream("GET", url) as response:
                response.raise_for_status()
                async with aiofiles.open(filepath, "wb") as f:
                    async for chunk in response.aiter_bytes(chunk_size=65536):
                        total_size += len(chunk)
                        if total_size > MAX_DOWNLOAD_SIZE:
                            logger.warning("下载文件超过大小限制 (%d bytes)，终止", total_size)
                            await f.close()
                            if os.path.exists(filepath):
                                os.remove(filepath)
                            return None
                        await f.write(chunk)

        local_url = f"/api/v1/upload/files/{subdir}/{filename}"
        logger.info("已下载结果到本地: %s -> %s (%d bytes)", url, local_url, total_size)
        return local_url

    except Exception as e:
        logger.warning("下载结果文件失败: %s, 错误: %s", url, e)
        return None


def _guess_extension(url: str, content_type: str, file_type: str) -> str:
    from urllib.parse import urlparse

    parsed = urlparse(url)
    path = parsed.path.lower()

    for ext in (VIDEO_EXTENSIONS if file_type == "video" else IMAGE_EXTENSIONS):
        if path.endswith(ext):
            return ext

    ct = content_type.lower()
    mime_map = {
        "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp",
        "image/gif": ".gif", "image/bmp": ".bmp",
        "video/mp4": ".mp4", "video/webm": ".webm",
        "video/quicktime": ".mov", "video/x-msvideo": ".avi",
        "application/octet-stream": ".mp4" if file_type == "video" else ".png",
    }
    for mime, ext in mime_map.items():
        if ct.startswith(mime):
            return ext

    return ".mp4" if file_type == "video" else ".png"


def delete_local_file(url: str):
    if not url or not url.startswith("/api/v1/upload/files/"):
        return

    try:
        relative = url.replace("/api/v1/upload/files/", "")
        parts = relative.split("/", 1)
        if len(parts) != 2:
            return

        subdir, filename = parts
        if not subdir or not filename:
            return
        filepath = os.path.realpath(os.path.join(settings.UPLOAD_DIR, subdir, filename))
        allowed_dir = os.path.realpath(os.path.join(settings.UPLOAD_DIR, subdir))

        if not filepath.startswith(allowed_dir + os.sep) and filepath != allowed_dir:
            return

        if os.path.exists(filepath) and os.path.isfile(filepath):
            os.remove(filepath)
            logger.info("已删除本地文件: %s", filepath)
    except Exception as e:
        logger.warning("删除本地文件失败: %s, 错误: %s", url, e)
