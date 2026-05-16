"""调试图片生成返回值"""
import asyncio
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.database import async_session
from app.services.ai_provider.doubao_image import DoubaoImageProvider
from app.utils.encryption import decrypt_api_key
from app.config import settings
from sqlalchemy import select
from app.models import ApiKey, AIModel

async def debug_generate():
    API_KEY = "sk-0Abr65646COV0qYTOdBGSgD6FVDRtCo49JzisULJ8kwTF9Df"
    BASE_URL = "https://ai.t8star.cn/volcv"

    provider = DoubaoImageProvider()
    provider.model_id = "doubao-seedream-5-0-260128"

    params = {
        "prompt": "一只可爱的小猫",
        "size": "1024x1024",
        "ratio": "1:1"
    }

    print("Testing generate...")
    result = await provider.generate(params, API_KEY, BASE_URL)
    print(f"Result type: {type(result)}")
    print(f"Result keys: {result.keys() if isinstance(result, dict) else 'Not a dict'}")
    print(f"Full result: {result}")

    if "images" in result:
        print(f"Images: {result['images']}")
    if "data" in result:
        print(f"Data: {result['data']}")

if __name__ == "__main__":
    asyncio.run(debug_generate())
