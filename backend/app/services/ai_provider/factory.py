from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.doubao_image import DoubaoImageProvider
from app.services.ai_provider.doubao_video import DoubaoVideoProvider
from app.services.ai_provider.seedance_video import SeedanceVideoProvider
from app.services.ai_provider.gemini_image import GeminiImageProvider


class AIProviderFactory:
    _provider_map = {
        "openai_image": DoubaoImageProvider,
        "openai_video": DoubaoVideoProvider,
        "google_image": GeminiImageProvider,
        "google_video": DoubaoVideoProvider,
        "volcengine_image": DoubaoImageProvider,
        "volcengine_video": SeedanceVideoProvider,
        "doubao_image": DoubaoImageProvider,
        "doubao_video": SeedanceVideoProvider,
        "anthropic_image": DoubaoImageProvider,
        "anthropic_video": DoubaoVideoProvider,
        "deepseek_image": DoubaoImageProvider,
        "deepseek_video": DoubaoVideoProvider,
    }

    @classmethod
    def get_provider(cls, model) -> BaseAIProvider:
        provider_name = f"{model.provider}_{model.type}"
        provider_class = cls._provider_map.get(provider_name)
        if not provider_class:
            raise ValueError(f"不支持的 Provider: {provider_name}")
        instance = provider_class()
        instance.model_id = model.name
        return instance

    @classmethod
    def register_provider(cls, name: str, provider_class: type):
        cls._provider_map[name] = provider_class
