from abc import ABC, abstractmethod


class BaseAIProvider(ABC):
    """AI 模型提供商抽象基类"""

    model_id: str = ""  # 由 factory 注入，对应 AIModel.name

    @abstractmethod
    async def generate(self, params: dict, api_key: str, base_url: str) -> dict:
        """提交生成任务
        同步模型: 返回 {"images": [...], "usage": {...}}
        异步模型: 返回 {"task_id": "..."}
        """
        pass

    @abstractmethod
    async def check_status(self, task_id: str, api_key: str, base_url: str) -> dict:
        """查询异步任务状态
        返回 {"status": "...", "progress": "...", "video_url": "...", ...}
        """
        pass
