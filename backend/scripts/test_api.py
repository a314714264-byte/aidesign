"""测试豆包 API 直接调用"""
import asyncio
import httpx

API_KEY = "sk-0Abr65646COV0qYTOdBGSgD6FVDRtCo49JzisULJ8kwTF9Df"
BASE_URL = "https://ai.t8star.cn/volcv"

async def test_image_api():
    """测试图片生成 API"""
    payload = {
        "model": "doubao-seedream-5-0-260128",
        "prompt": "一只可爱的小猫",
        "size": "1024x1024",
        "response_format": "url",
        "watermark": False,
        "output_format": "png",
    }

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_KEY}",
    }

    print(f"Testing: {BASE_URL}/v1/images/generations")
    print(f"Payload: {payload}")

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BASE_URL}/v1/images/generations",
                json=payload,
                headers=headers,
                timeout=60.0,
            )
            print(f"Status: {response.status_code}")
            print(f"Response: {response.text}")
    except Exception as e:
        print(f"Error: {e}")


async def test_image_api_v2():
    """测试图片生成 API (尝试不同的 endpoint)"""
    # 尝试不同的 endpoint 格式
    endpoints = [
        f"{BASE_URL}/v1/images/generations",
        f"{BASE_URL}/api/v3/images/generations",
        "https://ark.cn-beijing.volces.com/api/v3/images/generations",
    ]

    payload = {
        "model": "doubao-seedream-5-0-260128",
        "prompt": "一只可爱的小猫",
        "size": "1024x1024",
        "response_format": "url",
        "watermark": False,
    }

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_KEY}",
    }

    for endpoint in endpoints:
        print(f"\n--- Testing: {endpoint} ---")
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    endpoint,
                    json=payload,
                    headers=headers,
                    timeout=30.0,
                )
                print(f"Status: {response.status_code}")
                print(f"Response: {response.text[:500]}")
        except Exception as e:
            print(f"Error: {e}")


if __name__ == "__main__":
    asyncio.run(test_image_api_v2())
