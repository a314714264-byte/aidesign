from pydantic_settings import BaseSettings
import os
import logging

logger = logging.getLogger(__name__)

class Settings(BaseSettings):
    ENV: str = "development"

    DATABASE_URL: str = "sqlite+aiosqlite:///./ai_creation.db"

    @property
    def IS_PRODUCTION(self) -> bool:
        return self.ENV == "production"

    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    MASTER_KEY: str = ""

    AI_API_BASE_URL: str = "https://your-api-gateway.com"

    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://localhost:3001,http://localhost:4173,http://localhost:8086,http://localhost:8087,http://localhost:8680,http://localhost:8681"

    ADMIN_USERNAME: str = "admin"
    ADMIN_EMAIL: str = "admin@example.com"
    ADMIN_PASSWORD: str = ""

    PROXY_ALLOWED_DOMAINS: str = ""

    COMFYUI_URL: str = "http://127.0.0.1:8188"
    COMFYUI_WS_URL: str = "ws://127.0.0.1:8188"
    WORKFLOW_STORAGE_PATH: str = "./storage/results"
    WORKFLOW_RESULT_BASE_URL: str = "/api/v1/workflow-files/results"

    @property
    def is_sqlite(self) -> bool:
        return "sqlite" in self.DATABASE_URL

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def proxy_allowed_domain_list(self) -> list[str]:
        return [d.strip() for d in self.PROXY_ALLOWED_DOMAINS.split(",") if d.strip()]

    @property
    def effective_access_token_expire_minutes(self) -> int:
        return self.ACCESS_TOKEN_EXPIRE_MINUTES if self.IS_PRODUCTION else 1440

    @property
    def effective_refresh_token_expire_days(self) -> int:
        return self.REFRESH_TOKEN_EXPIRE_DAYS if self.IS_PRODUCTION else 30

    model_config = {
        "env_file": ".env",
        "case_sensitive": True,
        "extra": "ignore",
    }


settings = Settings()

_DEV_JWT = "dev-secret-key-for-testing-only"
_DEV_MASTER = "dev-master-key-32bytes-long-enough!!"
_DEV_PASS = "admin123"

if not settings.IS_PRODUCTION:
    if not settings.JWT_SECRET_KEY:
        settings.JWT_SECRET_KEY = _DEV_JWT
        logger.warning("[SECURITY] JWT_SECRET_KEY 使用开发默认值，仅限开发环境！")
    if not settings.MASTER_KEY:
        settings.MASTER_KEY = _DEV_MASTER
        logger.warning("[SECURITY] MASTER_KEY 使用开发默认值，仅限开发环境！")
    if not settings.ADMIN_PASSWORD:
        settings.ADMIN_PASSWORD = _DEV_PASS
        logger.warning("[SECURITY] ADMIN_PASSWORD 使用开发默认值，仅限开发环境！")
else:
    _missing = []
    if not settings.JWT_SECRET_KEY:
        _missing.append("JWT_SECRET_KEY")
    if not settings.MASTER_KEY:
        _missing.append("MASTER_KEY")
    if not settings.ADMIN_PASSWORD:
        _missing.append("ADMIN_PASSWORD")
    if _missing:
        logger.error("[SECURITY] 生产环境必须设置: %s，请在 .env 中配置！", ", ".join(_missing))
    if settings.CORS_ORIGINS == "*":
        logger.warning("[SECURITY] 生产环境 CORS_ORIGINS 不应使用 *，请配置具体域名！")
