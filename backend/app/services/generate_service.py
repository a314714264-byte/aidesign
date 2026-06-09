import datetime
import threading
import time
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models import Generation, AIModel, ApiKey, GenerationStatus, SystemConfig
from app.config import settings
from app.utils.encryption import decrypt_api_key
from app.services.ai_provider.factory import AIProviderFactory

_fail_counter_lock = threading.Lock()
_fail_counter: dict[str, int] = {}
_fail_timestamp: dict[str, float] = {}
_FAILOVER_THRESHOLD = 2
_RECOVERY_SECONDS = 1800


def _record_failure(base_url: str):
    with _fail_counter_lock:
        _fail_counter[base_url] = _fail_counter.get(base_url, 0) + 1
        _fail_timestamp[base_url] = time.time()


def _record_success(base_url: str):
    with _fail_counter_lock:
        _fail_counter.pop(base_url, None)
        _fail_timestamp.pop(base_url, None)


def _is_degraded(base_url: str) -> bool:
    with _fail_counter_lock:
        if _fail_counter.get(base_url, 0) < _FAILOVER_THRESHOLD:
            return False
        degraded_at = _fail_timestamp.get(base_url, 0)
        if time.time() - degraded_at >= _RECOVERY_SECONDS:
            _fail_counter.pop(base_url, None)
            _fail_timestamp.pop(base_url, None)
            return False
        return True


def get_failover_status() -> dict:
    with _fail_counter_lock:
        status = {}
        for url, count in _fail_counter.items():
            ts = _fail_timestamp.get(url, 0)
            remaining = max(0, _RECOVERY_SECONDS - (time.time() - ts)) if ts else 0
            status[url] = {"fail_count": count, "degraded": count >= _FAILOVER_THRESHOLD, "auto_recover_in_seconds": int(remaining) if count >= _FAILOVER_THRESHOLD else 0}
        return status


class GenerateService:
    def __init__(self, db: AsyncSession):
        self.db = db

    @staticmethod
    async def _get_global_api_key(db: AsyncSession) -> str | None:
        result = await db.execute(select(SystemConfig).where(SystemConfig.key == "ai_api_key"))
        config = result.scalar_one_or_none()
        if config and config.value:
            try:
                parts = config.value.split(":")
                if len(parts) == 2:
                    return decrypt_api_key(parts[0], parts[1])
            except Exception:
                pass
        return None

    @staticmethod
    async def _get_backup_api_key(db: AsyncSession) -> str | None:
        result = await db.execute(select(SystemConfig).where(SystemConfig.key == "ai_api_key_backup"))
        config = result.scalar_one_or_none()
        if config and config.value:
            try:
                parts = config.value.split(":")
                if len(parts) == 2:
                    return decrypt_api_key(parts[0], parts[1])
            except Exception:
                pass
        return None

    @staticmethod
    async def _get_base_url(db: AsyncSession) -> str:
        result = await db.execute(select(SystemConfig).where(SystemConfig.key == "ai_api_base_url"))
        config = result.scalar_one_or_none()
        if config and config.value:
            return config.value
        return settings.AI_API_BASE_URL

    @staticmethod
    async def _get_backup_base_url(db: AsyncSession) -> str | None:
        result = await db.execute(select(SystemConfig).where(SystemConfig.key == "ai_api_base_url_backup"))
        config = result.scalar_one_or_none()
        if config and config.value:
            return config.value
        return None

    @staticmethod
    async def _get_api_key(db: AsyncSession, model_id: str) -> str:
        global_key = await GenerateService._get_global_api_key(db)
        if global_key:
            return global_key
        stmt = select(ApiKey).where(
            ApiKey.model_id == model_id,
            ApiKey.is_active.is_(True)
        )
        result = await db.execute(stmt)
        api_key_record = result.scalar_one_or_none()
        if not api_key_record:
            raise ValueError("未配置该模型的 API Key")
        return decrypt_api_key(api_key_record.encrypted_key, api_key_record.iv)

    async def _resolve_api_config(self, model_id: str) -> tuple[str, str]:
        primary_url = await self._get_base_url(self.db)
        if _is_degraded(primary_url):
            backup_url = await self._get_backup_base_url(self.db)
            if backup_url:
                backup_key = await self._get_backup_api_key(self.db)
                if backup_key:
                    return backup_url, backup_key
                try:
                    key = await self._get_api_key(self.db, model_id)
                    return backup_url, key
                except ValueError:
                    pass
        try:
            key = await self._get_api_key(self.db, model_id)
            return primary_url, key
        except ValueError:
            backup_url = await self._get_backup_base_url(self.db)
            if backup_url:
                backup_key = await self._get_backup_api_key(self.db)
                if backup_key:
                    return backup_url, backup_key
            raise

    async def generate_image(self, generation: Generation, model: AIModel) -> dict:
        base_url, api_key = await self._resolve_api_config(model.id)
        provider = AIProviderFactory.get_provider(model)
        params = {
            "prompt": generation.prompt,
            **(generation.params or {}),
        }
        if generation.negative_prompt:
            params["negative_prompt"] = generation.negative_prompt
        try:
            result = await provider.generate(params, api_key, base_url)
            _record_success(base_url)
            return result
        except Exception:
            _record_failure(base_url)
            raise

    async def submit_video_generation(self, generation_id: str) -> str:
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
                base_url, api_key = await self._resolve_api_config_with_db(db, model.id)
                provider = AIProviderFactory.get_provider(model)
                params = {
                    "prompt": generation.prompt,
                    **(generation.params or {}),
                }
                result = await provider.generate(params, api_key, base_url)
                task_id = result.get("task_id")
                generation.task_id = task_id
                generation.status = GenerationStatus.processing
                await db.commit()
                _record_success(base_url)
                return task_id
            except Exception:
                await db.rollback()
                raise

    async def _resolve_api_config_with_db(self, db: AsyncSession, model_id: str) -> tuple[str, str]:
        primary_url = await self._get_base_url(db)
        if _is_degraded(primary_url):
            backup_url = await self._get_backup_base_url(db)
            if backup_url:
                backup_key = await self._get_backup_api_key(db)
                if backup_key:
                    return backup_url, backup_key
        try:
            key = await self._get_api_key(db, model_id)
            return primary_url, key
        except ValueError:
            backup_url = await self._get_backup_base_url(db)
            if backup_url:
                backup_key = await self._get_backup_api_key(db)
                if backup_key:
                    return backup_url, backup_key
            raise

    async def check_video_status(self, generation_id: str, task_id: str) -> dict:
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
            base_url, api_key = await self._resolve_api_config_with_db(db, model.id)
            provider = AIProviderFactory.get_provider(model)
            return await provider.check_status(task_id, api_key, base_url)

    async def complete_generation(self, generation_id: str, status_result: dict):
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
        from app.database import async_session
        async with async_session() as db:
            stmt = select(Generation).where(Generation.id == generation_id)
            result = await db.execute(stmt)
            generation = result.scalar_one_or_none()
            if not generation:
                return
            generation.progress = progress
            await db.commit()
