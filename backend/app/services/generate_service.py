import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models import Generation, AIModel, ApiKey, GenerationStatus
from app.config import settings
from app.utils.encryption import decrypt_api_key
from app.services.ai_provider.factory import AIProviderFactory


class GenerateService:
    def __init__(self, db: AsyncSession):
        self.db = db

    @staticmethod
    async def _get_api_key(db: AsyncSession, model_id: str) -> str:
        """获取模型的解密 API Key"""
        stmt = select(ApiKey).where(
            ApiKey.model_id == model_id,
            ApiKey.is_active.is_(True)
        )
        result = await db.execute(stmt)
        api_key_record = result.scalar_one_or_none()
        if not api_key_record:
            raise ValueError("未配置该模型的 API Key")
        return decrypt_api_key(api_key_record.encrypted_key, api_key_record.iv)

    async def generate_image(self, generation: Generation, model: AIModel) -> dict:
        """同步生成图片"""
        api_key = await self._get_api_key(self.db, model.id)
        provider = AIProviderFactory.get_provider(model)

        params = {
            "prompt": generation.prompt,
            **(generation.params or {}),
        }
        if generation.negative_prompt:
            params["negative_prompt"] = generation.negative_prompt

        return await provider.generate(params, api_key, settings.AI_API_BASE_URL)

    async def submit_video_generation(self, generation_id: str) -> str:
        """提交视频生成任务，返回 AI 平台的 task_id"""
        from app.database import async_session

        async with async_session() as db:
            try:
                stmt = select(Generation).where(Generation.id == generation_id)
                result = await db.execute(stmt)
                generation = result.scalar_one_or_none()
                if not generation:
                    raise ValueError("生成记录不存在")

                stmt = select(AIModel).where(AIModel.id == generation.model_id)
                result = await db.execute(stmt)
                model = result.scalar_one_or_none()
                if not model:
                    raise ValueError("模型不存在")

                api_key = await self._get_api_key(db, model.id)
                provider = AIProviderFactory.get_provider(model)

                params = {
                    "prompt": generation.prompt,
                    **(generation.params or {}),
                }

                result = await provider.generate(params, api_key, settings.AI_API_BASE_URL)
                task_id = result.get("task_id")

                generation.task_id = task_id
                generation.status = GenerationStatus.processing
                await db.commit()

                return task_id
            except Exception:
                await db.rollback()
                raise

    async def check_video_status(self, generation_id: str, task_id: str) -> dict:
        """查询视频生成状态"""
        from app.database import async_session

        async with async_session() as db:
            stmt = select(Generation).where(Generation.id == generation_id)
            result = await db.execute(stmt)
            generation = result.scalar_one_or_none()
            if not generation:
                raise ValueError("生成记录不存在")

            stmt = select(AIModel).where(AIModel.id == generation.model_id)
            result = await db.execute(stmt)
            model = result.scalar_one_or_none()
            if not model:
                raise ValueError("模型不存在")

            api_key = await self._get_api_key(db, model.id)
            provider = AIProviderFactory.get_provider(model)

            return await provider.check_status(task_id, api_key, settings.AI_API_BASE_URL)

    async def complete_generation(self, generation_id: str, status_result: dict):
        """标记生成完成"""
        from app.database import async_session

        async with async_session() as db:
            stmt = select(Generation).where(Generation.id == generation_id)
            result = await db.execute(stmt)
            generation = result.scalar_one_or_none()
            if not generation:
                return

            generation.status = GenerationStatus.completed
            generation.result_url = status_result.get("video_url")
            generation.completed_at = datetime.datetime.now(datetime.timezone.utc)
            await db.commit()

    async def fail_generation(self, generation_id: str, error: str):
        """标记生成失败"""
        from app.database import async_session

        async with async_session() as db:
            stmt = select(Generation).where(Generation.id == generation_id)
            result = await db.execute(stmt)
            generation = result.scalar_one_or_none()
            if not generation:
                return

            generation.status = GenerationStatus.failed
            generation.error_message = error
            await db.commit()

    async def update_progress(self, generation_id: str, progress: str):
        """更新生成进度"""
        from app.database import async_session

        async with async_session() as db:
            stmt = select(Generation).where(Generation.id == generation_id)
            result = await db.execute(stmt)
            generation = result.scalar_one_or_none()
            if not generation:
                return

            generation.progress = progress
            await db.commit()
