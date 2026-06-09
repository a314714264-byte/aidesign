import os
import re
import uuid
import aiofiles
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from app.utils.auth import get_current_user
from app.config import settings

upload_router = APIRouter(prefix="/api/v1/upload", tags=["上传"])

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".webm"}
MAX_IMAGE_SIZE = 30 * 1024 * 1024
MAX_VIDEO_SIZE = 100 * 1024 * 1024

IMAGE_MIME_MAP = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".bmp": "image/bmp",
    ".gif": "image/gif",
}

VIDEO_MIME_MAP = {
    ".mp4": "video/mp4",
    ".mov": "video/quicktime",
    ".avi": "video/x-msvideo",
    ".webm": "video/webm",
}

IMAGE_MAGIC_BYTES = {
    b'\xff\xd8\xff': 'image/jpeg',
    b'\x89PNG\r\n\x1a\n': 'image/png',
    b'RIFF': 'image/webp',
    b'BM': 'image/bmp',
    b'GIF87a': 'image/gif',
    b'GIF89a': 'image/gif',
}

VIDEO_MAGIC_BYTES = {
    b'\x00\x00\x00': 'video/mp4',       # MP4: 以4字节size开头
    b'\x1aE\xdf\xa3': 'video/webm',     # WebM/Matroska
}


def _check_magic_bytes(content: bytes, allowed_magic: dict) -> bool:
    for magic in allowed_magic:
        if content[:len(magic)] == magic:
            return True
    # MP4/3GP/MOV: bytes 4-7 为 'ftyp'
    if len(content) >= 8 and content[4:8] == b'ftyp':
        return True
    return False


def _validate_filepath(filename: str, subdir: str) -> str:
    if ".." in filename or "/" in filename or "\\" in filename or "\0" in filename:
        raise HTTPException(status_code=400, detail="非法文件名")

    base_name = os.path.splitext(filename)[0]
    if not re.match(r"^[a-f0-9]{32}$", base_name):
        raise HTTPException(status_code=400, detail="非法文件名")

    allowed_dir = os.path.realpath(os.path.join(settings.UPLOAD_DIR, subdir))
    filepath = os.path.realpath(os.path.join(settings.UPLOAD_DIR, subdir, filename))

    if not filepath.startswith(allowed_dir + os.sep) and filepath != allowed_dir:
        raise HTTPException(status_code=403, detail="禁止访问")

    return filepath


@upload_router.post("/image")
async def upload_image(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"不支持的图片格式: {ext}")

    content = await file.read()
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=400, detail="图片大小不能超过30MB")

    if len(content) > 8 and not _check_magic_bytes(content, IMAGE_MAGIC_BYTES):
        raise HTTPException(status_code=400, detail="文件内容与图片格式不匹配")

    upload_dir = os.path.join(settings.UPLOAD_DIR, "images")
    os.makedirs(upload_dir, exist_ok=True)

    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(upload_dir, filename)

    async with aiofiles.open(filepath, "wb") as f:
        await f.write(content)

    return {
        "url": f"/api/v1/upload/files/images/{filename}",
        "filename": file.filename,
        "size": len(content),
    }


@upload_router.post("/video")
async def upload_video(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"不支持的视频格式: {ext}")

    content = await file.read()
    if len(content) > MAX_VIDEO_SIZE:
        raise HTTPException(status_code=400, detail="视频大小不能超过100MB")

    if len(content) > 8 and not _check_magic_bytes(content, VIDEO_MAGIC_BYTES):
        raise HTTPException(status_code=400, detail="文件内容与视频格式不匹配")

    upload_dir = os.path.join(settings.UPLOAD_DIR, "videos")
    os.makedirs(upload_dir, exist_ok=True)

    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(upload_dir, filename)

    async with aiofiles.open(filepath, "wb") as f:
        await f.write(content)

    return {
        "url": f"/api/v1/upload/files/videos/{filename}",
        "filename": file.filename,
        "size": len(content),
    }


@upload_router.get("/files/images/{filename}")
async def serve_image(
    filename: str,
):
    filepath = _validate_filepath(filename, "images")
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="文件不存在")

    ext = os.path.splitext(filename)[1].lower()
    media_type = IMAGE_MIME_MAP.get(ext, "application/octet-stream")
    return FileResponse(
        filepath,
        media_type=media_type,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400",
        },
    )


@upload_router.get("/files/videos/{filename}")
async def serve_video(
    filename: str,
):
    filepath = _validate_filepath(filename, "videos")
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="文件不存在")

    ext = os.path.splitext(filename)[1].lower()
    media_type = VIDEO_MIME_MAP.get(ext, "application/octet-stream")
    return FileResponse(
        filepath,
        media_type=media_type,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400",
        },
    )
