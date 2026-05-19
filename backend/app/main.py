from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import select
import os
from app.config import settings
from app.database import init_db, async_session
from app.api.auth import router as auth_router
from app.api.user import router as user_router
from app.api.generate import generate_router, model_router, gallery_router, proxy_router
from app.api.admin import router as admin_router
from app.api.upload import upload_router
from app.api.credit_package import router as credit_package_router
from app.api.prompt_suggestion import admin_prompt_router, public_prompt_router
from app.api.workflow import router as workflow_router
from app.api.workflow_run import router as workflow_run_router
from app.middleware import RateLimitMiddleware
from app.models import User, UserRole, UserStatus, AIModel, CreditLog, CreditLogReason
from sqlalchemy.orm.attributes import flag_modified
from app.utils.auth import hash_password
import uuid

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期：启动时初始化数据库和种子数据"""
    # 1. 创建数据库表
    await init_db()

    async with async_session() as db:
        try:
            # 2. 创建管理员账号（如果不存在）
            stmt = select(User).where(User.email == settings.ADMIN_EMAIL)
            result = await db.execute(stmt)
            admin_user = result.scalar_one_or_none()

            if not admin_user:
                admin_user = User(
                    id=str(uuid.uuid4()),
                    username=settings.ADMIN_USERNAME,
                    email=settings.ADMIN_EMAIL,
                    password_hash=hash_password(settings.ADMIN_PASSWORD),
                    credits=0,
                    role=UserRole.admin,
                    status=UserStatus.active,
                )
                db.add(admin_user)
                await db.flush()

                # 3. 仅首次创建时给管理员充值 10000 积分
                admin_user.credits = 10000
                credit_log = CreditLog(
                    id=str(uuid.uuid4()),
                    user_id=admin_user.id,
                    change_amount=10000,
                    balance_after=10000,
                    reason=CreditLogReason.admin_recharge,
                    remark="系统初始化管理员充值",
                )
                db.add(credit_log)
                await db.flush()
            else:
                # 管理员已存在，同步更新用户名和密码
                admin_user.username = settings.ADMIN_USERNAME
                admin_user.password_hash = hash_password(settings.ADMIN_PASSWORD)
                await db.flush()

            # 4. 插入 AI 模型（如果不存在）
            seed_models = [
                {
                    "name": "gpt-image-2",
                    "provider": "openai",
                    "type": "image",
                    "description": "OpenAI GPT-Image-2 图像生成模型，支持文生图和图生图，支持多种分辨率和画质",
                    "base_cost": 10,
                    "sort_order": 1,
                    "config": {
                        "supported_params": {
                            "size": {
                                "label": "图片尺寸",
                                "type": "select",
                                "default": "auto",
                                "options": [
                                    {"label": "自动", "value": "auto", "cost": 10},
                                    {"label": "1:1 正方形 (1024x1024)", "value": "1024x1024", "cost": 10},
                                    {"label": "3:2 横屏 (1536x1024)", "value": "1536x1024", "cost": 12},
                                    {"label": "2:3 竖屏 (1024x1536)", "value": "1024x1536", "cost": 12},
                                    {"label": "16:9 横屏 (2048x1152)", "value": "2048x1152", "cost": 20},
                                    {"label": "2K 正方形 (2048x2048)", "value": "2048x2048", "cost": 25},
                                    {"label": "4K 横屏 (3840x2160)", "value": "3840x2160", "cost": 50},
                                    {"label": "4K 竖屏 (2160x3840)", "value": "2160x3840", "cost": 50},
                                ],
                            },
                            "quality": {
                                "label": "画质",
                                "type": "select",
                                "default": "auto",
                                "options": [
                                    {"label": "自动", "value": "auto", "cost": 10},
                                    {"label": "低", "value": "low", "cost": 6},
                                    {"label": "中", "value": "medium", "cost": 10},
                                    {"label": "高", "value": "high", "cost": 20},
                                ],
                            },
                        },
                        "max_images": 4,
                        "max_prompt_length": 32000,
                        "supported_modes": ["text2img", "img2img"],
                    },
                },
                {
                    "name": "gemini-3.1-flash-image-preview",
                    "provider": "google",
                    "type": "image",
                    "description": "Google Gemini 图像生成模型，快速高质量出图，支持图生图",
                    "base_cost": 8,
                    "sort_order": 2,
                    "config": {
                        "supported_params": {
                            "aspect_ratio": {
                                "label": "画面比例",
                                "type": "select",
                                "default": "1:1",
                                "options": [
                                    {"label": "1:1 方形", "value": "1:1", "cost": 8},
                                    {"label": "4:3 横版", "value": "4:3", "cost": 8},
                                    {"label": "3:4 竖版", "value": "3:4", "cost": 8},
                                    {"label": "16:9 横屏", "value": "16:9", "cost": 8},
                                    {"label": "9:16 竖屏", "value": "9:16", "cost": 8},
                                    {"label": "3:2 横版", "value": "3:2", "cost": 8},
                                    {"label": "2:3 竖版", "value": "2:3", "cost": 8},
                                    {"label": "4:5", "value": "4:5", "cost": 8},
                                    {"label": "5:4", "value": "5:4", "cost": 8},
                                    {"label": "21:9 超宽", "value": "21:9", "cost": 8},
                                ],
                            },
                            "image_size": {
                                "label": "分辨率",
                                "type": "select",
                                "default": "1K",
                                "options": [
                                    {"label": "512 快速", "value": "512", "cost": 5},
                                    {"label": "1K 标清", "value": "1K", "cost": 8},
                                    {"label": "2K 高清", "value": "2K", "cost": 12},
                                    {"label": "4K 超清", "value": "4K", "cost": 20},
                                ],
                            },
                        },
                        "max_images": 2,
                        "max_prompt_length": 4000,
                        "supported_modes": ["text2img", "img2img"],
                    },
                },
                {
                    "name": "doubao-seedream-5-0-260128",
                    "provider": "volcengine",
                    "type": "image",
                    "description": "豆包 Seedream 5.0 图像生成模型，支持文生图和图生图",
                    "base_cost": 10,
                    "sort_order": 3,
                    "config": {
                        "supported_params": {
                            "size": {
                                "label": "图片尺寸",
                                "type": "select",
                                "default": "1024x1024",
                                "options": [
                                    {"label": "1:1 (1024x1024)", "value": "1024x1024", "cost": 10},
                                    {"label": "3:4 (768x1024)", "value": "768x1024", "cost": 10},
                                    {"label": "4:3 (1024x768)", "value": "1024x768", "cost": 10},
                                    {"label": "9:16 (576x1024)", "value": "576x1024", "cost": 10},
                                    {"label": "16:9 (1024x576)", "value": "1024x576", "cost": 10},
                                ],
                            },
                            "seed": {
                                "label": "随机种子",
                                "type": "number",
                                "default": -1,
                                "min": -1,
                                "max": 2147483647,
                                "description": "-1为随机，指定值可复现结果",
                            },
                        },
                        "max_images": 1,
                        "max_prompt_length": 6000,
                        "max_negative_prompt_length": 2000,
                        "supported_modes": ["text2img", "img2img"],
                    },
                },
                {
                    "name": "veo3.1",
                    "provider": "google",
                    "type": "video",
                    "description": "Google Veo 3.1 快速视频生成模型，支持视频自动配套音频生成，性价比最高",
                    "base_cost": 50,
                    "sort_order": 4,
                    "config": {
                        "supported_params": {
                            "aspect_ratio": {
                                "label": "画面比例",
                                "type": "select",
                                "default": "16:9",
                                "options": [
                                    {"label": "16:9 横屏", "value": "16:9"},
                                    {"label": "9:16 竖屏", "value": "9:16"},
                                ],
                            },
                            "enhance_prompt": {
                                "label": "优化提示词",
                                "type": "select",
                                "default": True,
                                "options": [
                                    {"label": "开启（中文自动转英文）", "value": True},
                                    {"label": "关闭", "value": False},
                                ],
                            },
                            "enable_upsample": {
                                "label": "分辨率提升",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启（返回1080p）", "value": True},
                                ],
                            },
                        },
                        "max_prompt_length": 5000,
                        "max_images": 2,
                        "supported_modes": ["text2video", "img2video"],
                    },
                },
                {
                    "name": "veo3.1-pro",
                    "provider": "google",
                    "type": "video",
                    "description": "Google Veo 3.1 高质量视频生成模型，支持视频自动配套音频生成，质量超高",
                    "base_cost": 100,
                    "sort_order": 7,
                    "config": {
                        "supported_params": {
                            "aspect_ratio": {
                                "label": "画面比例",
                                "type": "select",
                                "default": "16:9",
                                "options": [
                                    {"label": "16:9 横屏", "value": "16:9"},
                                    {"label": "9:16 竖屏", "value": "9:16"},
                                ],
                            },
                            "enhance_prompt": {
                                "label": "优化提示词",
                                "type": "select",
                                "default": True,
                                "options": [
                                    {"label": "开启（中文自动转英文）", "value": True},
                                    {"label": "关闭", "value": False},
                                ],
                            },
                            "enable_upsample": {
                                "label": "分辨率提升",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启（返回1080p）", "value": True},
                                ],
                            },
                        },
                        "max_prompt_length": 5000,
                        "max_images": 2,
                        "supported_modes": ["text2video", "img2video"],
                    },
                },
                {
                    "name": "doubao-seedance-2-0-260128",
                    "provider": "volcengine",
                    "type": "video",
                    "description": "豆包 Seedance 2.0 视频生成模型，高质量文生视频，支持参考图/视频/音频",
                    "base_cost": 50,
                    "sort_order": 5,
                    "config": {
                        "supported_params": {
                            "duration": {
                                "label": "视频时长",
                                "type": "select",
                                "default": 5,
                                "options": [
                                    {"label": "5秒", "value": 5, "cost": 50},
                                    {"label": "10秒", "value": 10, "cost": 100},
                                ],
                            },
                            "resolution": {
                                "label": "分辨率",
                                "type": "select",
                                "default": "480p",
                                "options": [
                                    {"label": "480p 标清", "value": "480p", "cost": 50},
                                    {"label": "720p 高清", "value": "720p", "cost": 70},
                                    {"label": "1080p 全高清", "value": "1080p", "cost": 100},
                                ],
                            },
                            "ratio": {
                                "label": "画面比例",
                                "type": "select",
                                "default": "16:9",
                                "options": [
                                    {"label": "16:9 横屏", "value": "16:9"},
                                    {"label": "9:16 竖屏", "value": "9:16"},
                                    {"label": "4:3 横版", "value": "4:3"},
                                    {"label": "3:4 竖版", "value": "3:4"},
                                    {"label": "1:1 方形", "value": "1:1"},
                                    {"label": "21:9 超宽", "value": "21:9"},
                                    {"label": "9:21 超高", "value": "9:21"},
                                    {"label": "自适应", "value": "adaptive"},
                                ],
                            },
                            "seed": {
                                "label": "随机种子",
                                "type": "number",
                                "default": -1,
                                "min": -1,
                                "max": 2147483647,
                                "description": "-1为随机，指定值可复现结果",
                            },
                            "generate_audio": {
                                "label": "生成音频",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启", "value": True},
                                ],
                            },
                            "return_last_frame": {
                                "label": "返回尾帧",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启", "value": True},
                                ],
                            },
                            "watermark": {
                                "label": "水印",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启（右下角AI生成水印）", "value": True},
                                ],
                            },
                        },
                        "max_duration": 10,
                        "max_prompt_length": 500,
                        "max_images": 9,
                        "max_videos": 3,
                        "supported_modes": ["text2video", "img2video", "video2video"],
                    },
                },
                {
                    "name": "doubao-seedance-2-0-fast-260128",
                    "provider": "volcengine",
                    "type": "video",
                    "description": "豆包 Seedance 2.0 快速视频生成模型，支持参考图/视频/音频",
                    "base_cost": 40,
                    "sort_order": 6,
                    "config": {
                        "supported_params": {
                            "duration": {
                                "label": "视频时长",
                                "type": "select",
                                "default": 5,
                                "options": [
                                    {"label": "5秒", "value": 5, "cost": 40},
                                    {"label": "10秒", "value": 10, "cost": 80},
                                ],
                            },
                            "resolution": {
                                "label": "分辨率",
                                "type": "select",
                                "default": "480p",
                                "options": [
                                    {"label": "480p 标清", "value": "480p", "cost": 40},
                                    {"label": "720p 高清", "value": "720p", "cost": 55},
                                    {"label": "1080p 全高清", "value": "1080p", "cost": 80},
                                ],
                            },
                            "ratio": {
                                "label": "画面比例",
                                "type": "select",
                                "default": "16:9",
                                "options": [
                                    {"label": "16:9 横屏", "value": "16:9"},
                                    {"label": "9:16 竖屏", "value": "9:16"},
                                    {"label": "4:3 横版", "value": "4:3"},
                                    {"label": "3:4 竖版", "value": "3:4"},
                                    {"label": "1:1 方形", "value": "1:1"},
                                    {"label": "21:9 超宽", "value": "21:9"},
                                    {"label": "9:21 超高", "value": "9:21"},
                                    {"label": "自适应", "value": "adaptive"},
                                ],
                            },
                            "seed": {
                                "label": "随机种子",
                                "type": "number",
                                "default": -1,
                                "min": -1,
                                "max": 2147483647,
                                "description": "-1为随机，指定值可复现结果",
                            },
                            "generate_audio": {
                                "label": "生成音频",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启", "value": True},
                                ],
                            },
                            "return_last_frame": {
                                "label": "返回尾帧",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启", "value": True},
                                ],
                            },
                            "watermark": {
                                "label": "水印",
                                "type": "select",
                                "default": False,
                                "options": [
                                    {"label": "关闭", "value": False},
                                    {"label": "开启（右下角AI生成水印）", "value": True},
                                ],
                            },
                        },
                        "max_duration": 10,
                        "max_prompt_length": 500,
                        "max_images": 9,
                        "max_videos": 3,
                        "supported_modes": ["text2video", "img2video", "video2video"],
                    },
                },
            ]

            for model_data in seed_models:
                stmt_m = select(AIModel).where(AIModel.name == model_data["name"])
                result_m = await db.execute(stmt_m)
                existing = result_m.scalar_one_or_none()
                if existing is None:
                    m = AIModel(
                        id=str(uuid.uuid4()),
                        name=model_data["name"],
                        provider=model_data["provider"],
                        type=model_data["type"],
                        description=model_data["description"],
                        icon_url=None,
                        base_cost=model_data["base_cost"],
                        config=model_data["config"],
                        is_active=True,
                        sort_order=model_data["sort_order"],
                    )
                    db.add(m)
                else:
                    existing.config = model_data["config"]
                    existing.description = model_data["description"]
                    existing.base_cost = model_data["base_cost"]
                    existing.sort_order = model_data["sort_order"]
                    flag_modified(existing, "config")

            await db.commit()
            logger.info("数据库初始化完成：管理员账号、示例模型已就绪")
        except Exception as e:
            await db.rollback()
            logger.error("数据库初始化失败: %s", e)
            raise

    yield  # ← 启动完成，应用运行中；yield 之后是关闭逻辑

    # 关闭共享 HTTP 客户端
    from app.services.ai_provider.http_client import close_shared_client
    await close_shared_client()

    # 等待后台生成任务完成（最多 10 秒）
    from app.api.generate import _background_tasks
    import asyncio
    for task in list(_background_tasks):
        if not task.done():
            task.cancel()
    if _background_tasks:
        await asyncio.wait(_background_tasks, timeout=10)
    _background_tasks.clear()

    logger.info("应用关闭，资源已释放")


app = FastAPI(
    title="AI 创作平台",
    description="类似 LibLib 的 AI 在线创作平台，支持图片生成和视频生成",
    version="1.0.0",
    docs_url=None if settings.IS_PRODUCTION else "/docs",
    redoc_url=None if settings.IS_PRODUCTION else "/redoc",
    openapi_url=None if settings.IS_PRODUCTION else "/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(RateLimitMiddleware, default_limit=60, default_window=60)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if settings.IS_PRODUCTION:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob: https:; "
            "media-src 'self' blob: https:; "
            "connect-src 'self' https:; "
            "font-src 'self' data:; "
            "frame-ancestors 'none'"
        )
    return response

# 注册路由
app.include_router(auth_router)
app.include_router(user_router)
app.include_router(model_router)
app.include_router(gallery_router)
app.include_router(generate_router)
app.include_router(proxy_router)
app.include_router(upload_router)
app.include_router(admin_router)
app.include_router(credit_package_router)
app.include_router(admin_prompt_router)
app.include_router(public_prompt_router)
app.include_router(workflow_router)
app.include_router(workflow_run_router)

os.makedirs(os.path.join(settings.WORKFLOW_STORAGE_PATH, "results"), exist_ok=True)


# 全局异常处理：处理请求验证错误（422）
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """处理 Pydantic 验证错误，返回更友好的错误信息"""
    errors = exc.errors()
    messages = []
    for error in errors:
        field = error.get('loc', ['unknown'])[-1]
        msg = error.get('msg', '验证失败')
        messages.append(f"{field}: {msg}")
    return JSONResponse(
        status_code=422,
        content={"detail": "; ".join(messages)}
    )


@app.get("/")
async def root():
    return {"message": "AI 创作平台 API", "version": "1.0.0"}


@app.get("/health")
async def health_check():
    return {"status": "ok"}
