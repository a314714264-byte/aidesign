from app.services.ai_provider.base import BaseAIProvider
from app.services.ai_provider.newapi_image import NewAPIImageProvider
from app.services.ai_provider.newapi_video import NewAPIVideoProvider


class AIProviderFactory:
    _provider_map = {
        "openai_image": NewAPIImageProvider,
        "google_image": NewAPIImageProvider,
        "volcengine_image": NewAPIImageProvider,
        "doubao_image": NewAPIImageProvider,
        "anthropic_image": NewAPIImageProvider,
        "deepseek_image": NewAPIImageProvider,
        "openai_video": NewAPIVideoProvider,
        "google_video": NewAPIVideoProvider,
        "volcengine_video": NewAPIVideoProvider,
        "doubao_video": NewAPIVideoProvider,
        "anthropic_video": NewAPIVideoProvider,
        "deepseek_video": NewAPIVideoProvider,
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
