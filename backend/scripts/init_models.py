"""
初始化脚本：添加豆包 AI 模型和 API Key
"""
import asyncio
import sys
import os

# 添加项目根目录到 Python 路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.database import init_db, async_session
from app.models import AIModel, ApiKey
from app.utils.encryption import encrypt_api_key
from sqlalchemy import select


# 图片模型配置
IMAGE_MODEL_CONFIG = {
    "provider": "doubao",
    "model_id": "doubao-seedream-5-0-260128",
    "type": "image",
    "api_endpoint": "/v1/images/generations",
    "async": False,
    "supported_params": {
        "prompt": {
            "type": "text",
            "label": "提示词",
            "required": True,
            "max_length": 600,
            "placeholder": "描述你想要生成的图片内容，中英文均可..."
        },
        "image": {
            "type": "image_upload",
            "label": "参考图片 (图生图)",
            "required": False,
            "max_count": 5,
            "accept": "image/*"
        },
        "size": {
            "type": "select",
            "label": "图片尺寸",
            "required": False,
            "options": [
                {"value": "2K", "label": "2K (推荐)", "cost": 5},
                {"value": "3K", "label": "3K 高清", "cost": 10}
            ],
            "default": "2K"
        },
        "ratio": {
            "type": "select",
            "label": "画面比例",
            "required": False,
            "options": [
                {"value": "1:1", "label": "1:1 方形"},
                {"value": "4:3", "label": "4:3 横版"},
                {"value": "3:4", "label": "3:4 竖版"},
                {"value": "16:9", "label": "16:9 宽屏"},
                {"value": "9:16", "label": "9:16 竖屏"}
            ],
            "default": "1:1"
        },
        "watermark": {
            "type": "toggle",
            "label": "添加水印",
            "required": False,
            "default": False
        },
        "output_format": {
            "type": "select",
            "label": "输出格式",
            "required": False,
            "options": [
                {"value": "png", "label": "PNG (无损)"},
                {"value": "jpeg", "label": "JPEG (较小)"}
            ],
            "default": "png"
        }
    }
}

# 视频模型配置
VIDEO_MODEL_CONFIG = {
    "provider": "doubao",
    "model_id": "doubao-seedance-2-0-fast-260128",
    "type": "video",
    "api_endpoint": "/v2/videos/generations",
    "status_endpoint": "/v2/videos/generations/{task_id}",
    "async": True,
    "supported_params": {
        "prompt": {
            "type": "text",
            "label": "提示词",
            "required": True,
            "max_length": 500,
            "placeholder": "描述你想要生成的视频内容，中英文均可..."
        },
        "images": {
            "type": "image_upload",
            "label": "参考图片 (图生视频)",
            "required": False,
            "max_count": 5,
            "accept": "image/*"
        },
        "duration": {
            "type": "select",
            "label": "视频时长",
            "required": True,
            "options": [
                {"value": "5", "label": "5秒", "cost": 20},
                {"value": "10", "label": "10秒", "cost": 40}
            ],
            "default": "5"
        },
        "resolution": {
            "type": "select",
            "label": "分辨率",
            "required": False,
            "options": [
                {"value": "480p", "label": "480p 标清", "cost": 20},
                {"value": "720p", "label": "720p 高清", "cost": 30},
                {"value": "1080p", "label": "1080p 全高清", "cost": 50}
            ],
            "default": "480p"
        },
        "ratio": {
            "type": "select",
            "label": "画面比例",
            "required": False,
            "options": [
                {"value": "16:9", "label": "16:9 横屏"},
                {"value": "9:16", "label": "9:16 竖屏"},
                {"value": "1:1", "label": "1:1 方形"},
                {"value": "4:3", "label": "4:3"},
                {"value": "3:4", "label": "3:4"}
            ],
            "default": "16:9"
        },
        "watermark": {
            "type": "toggle",
            "label": "添加水印",
            "required": False,
            "default": False
        },
        "seed": {
            "type": "number",
            "label": "随机种子",
            "required": False,
            "min": 0,
            "max": 2147483647,
            "placeholder": "留空为随机"
        }
    }
}


async def init_models():
    """初始化 AI 模型数据"""
    async with async_session() as db:
        # 检查图片模型是否已存在
        stmt = select(AIModel).where(AIModel.name == "豆包 Seedream 5.0")
        result = await db.execute(stmt)
        image_model = result.scalar_one_or_none()

        if not image_model:
            image_model = AIModel(
                name="豆包 Seedream 5.0",
                provider="doubao",
                type="image",
                description="豆包图片生成模型，支持文生图和图生图",
                icon_url="https://ark.cn-beijing.volces.com/images/seedream.png",
                base_cost=5,
                config=IMAGE_MODEL_CONFIG,
                is_active=True,
                sort_order=1
            )
            db.add(image_model)
            await db.commit()
            print(f"[添加] 图片模型成功: {image_model.id}")
        else:
            print(f"[存在] 图片模型已存在: {image_model.id}")

        # 检查视频模型是否已存在
        stmt = select(AIModel).where(AIModel.name == "豆包 Seedance 2.0 Fast")
        result = await db.execute(stmt)
        video_model = result.scalar_one_or_none()

        if not video_model:
            video_model = AIModel(
                name="豆包 Seedance 2.0 Fast",
                provider="doubao",
                type="video",
                description="豆包视频生成模型，支持文生视频和图生视频",
                icon_url="https://ark.cn-beijing.volces.com/images/seedance.png",
                base_cost=20,
                config=VIDEO_MODEL_CONFIG,
                is_active=True,
                sort_order=2
            )
            db.add(video_model)
            await db.commit()
            print(f"[添加] 视频模型成功: {video_model.id}")
        else:
            print(f"[存在] 视频模型已存在: {video_model.id}")

        return image_model, video_model


async def add_api_key(model_id: str, api_key: str):
    """添加 API Key"""
    async with async_session() as db:
        # 检查是否已有 Key
        stmt = select(ApiKey).where(ApiKey.model_id == model_id)
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        # 加密 API Key
        encrypted_key, iv = encrypt_api_key(api_key)

        if existing:
            # 更新现有 Key
            existing.encrypted_key = encrypted_key
            existing.iv = iv
            existing.is_active = True
            await db.commit()
            print(f"[更新] API Key: {model_id}")
        else:
            # 创建新 Key
            new_key = ApiKey(
                model_id=model_id,
                encrypted_key=encrypted_key,
                iv=iv,
                is_active=True
            )
            db.add(new_key)
            await db.commit()
            print(f"[添加] API Key: {model_id}")


async def main():
    # 用户提供的 API Key
    API_KEY = "sk-0Abr65646COV0qYTOdBGSgD6FVDRtCo49JzisULJ8kwTF9Df"

    print("[开始] 初始化...")

    # 初始化数据库
    await init_db()
    print("[完成] 数据库初始化")

    # 初始化模型
    image_model, video_model = await init_models()

    # 为两个模型添加相同的 API Key（豆包平台使用同一个 Key）
    await add_api_key(image_model.id, API_KEY)
    await add_api_key(video_model.id, API_KEY)

    print("\n[完成] 初始化完成！")
    print(f"  - 图片模型: {image_model.name}")
    print(f"  - 视频模型: {video_model.name}")
    print("  - API Key 已添加到两个模型")


if __name__ == "__main__":
    asyncio.run(main())
