from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator, PlainSerializer
from typing import Optional, Annotated
from datetime import datetime
import re
import uuid


def _serialize_utc_datetime(v: datetime) -> str:
    if v.tzinfo is None:
        return v.isoformat() + "Z"
    return v.isoformat()


UtcDatetime = Annotated[datetime, PlainSerializer(_serialize_utc_datetime, return_type=str)]


class _BaseModel(BaseModel):
    model_config = ConfigDict(protected_namespaces=())


def _validate_password_strength(v: str) -> str:
    if len(v) < 8:
        raise ValueError("密码至少 8 个字符")
    if not re.search(r"[a-zA-Z]", v):
        raise ValueError("密码需包含字母")
    if not re.search(r"\d", v):
        raise ValueError("密码需包含数字")
    return v


# ============ Auth Schemas ============

class RegisterRequest(_BaseModel):
    username: str = Field(..., min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_]+$")
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    invite_code: str = Field(..., min_length=1)

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        return _validate_password_strength(v)


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: Optional[dict] = None


class RefreshTokenRequest(BaseModel):
    refresh_token: str


# ============ User Schemas ============

class UserProfile(BaseModel):
    id: str
    username: str
    email: str
    avatar_url: Optional[str] = None
    credits: int
    role: str
    status: Optional[str] = None
    created_at: UtcDatetime

    model_config = ConfigDict(from_attributes=True)


class UpdateProfileRequest(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_]+$")
    avatar_url: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    old_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v):
        return _validate_password_strength(v)


# ============ Credit Schemas ============

class CreditBalanceResponse(BaseModel):
    credits: int


class CreditLogResponse(BaseModel):
    id: str
    user_id: str
    username: Optional[str] = None
    change_amount: int
    balance_after: int
    reason: str
    remark: Optional[str] = None
    created_at: UtcDatetime

    model_config = ConfigDict(from_attributes=True)


class AdminRechargeRequest(_BaseModel):
    user_id: Optional[str] = None
    username: Optional[str] = None
    amount: int = Field(..., gt=0)
    remark: Optional[str] = None


# ============ Generation Schemas ============

class GenerateImageRequest(_BaseModel):
    model_id: str
    prompt: str = Field(..., min_length=1, max_length=6000)
    negative_prompt: Optional[str] = None
    images: Optional[list[str]] = None
    params: dict = {}


class GenerateVideoRequest(_BaseModel):
    model_id: str
    prompt: str = Field(..., min_length=1, max_length=5000)
    images: Optional[list[str]] = None
    videos: Optional[list[str]] = None
    audios: Optional[list[str]] = None
    params: dict = {}


class GenerationResponse(_BaseModel):
    id: str
    type: str
    model_id: str
    prompt: str
    negative_prompt: Optional[str] = None
    params: dict = {}
    status: str
    result_url: Optional[str] = None
    result_urls: Optional[list[str]] = None
    error_message: Optional[str] = None
    cost_credits: int
    progress: Optional[str] = None
    created_at: UtcDatetime
    completed_at: Optional[UtcDatetime] = None
    model_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TaskStatusResponse(_BaseModel):
    id: str
    status: str
    progress: Optional[str] = None
    result_url: Optional[str] = None
    result_urls: Optional[list[str]] = None
    error_message: Optional[str] = None
    metadata_: Optional[dict] = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# ============ Model Schemas ============

class ModelListItem(BaseModel):
    id: str
    name: str
    provider: str
    type: str
    description: Optional[str] = None
    icon_url: Optional[str] = None
    base_cost: int
    config: dict = {}
    is_active: bool
    sort_order: int

    model_config = ConfigDict(from_attributes=True)


class ModelParamsResponse(BaseModel):
    id: str
    name: str
    type: str
    config: dict

    model_config = ConfigDict(from_attributes=True)


# ============ Admin Schemas ============

class AdminCreateModelRequest(BaseModel):
    name: str
    provider: str
    type: str
    description: Optional[str] = None
    icon_url: Optional[str] = None
    base_cost: int = 0
    config: dict = {}
    sort_order: int = 0


class AdminUpdateModelRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon_url: Optional[str] = None
    base_cost: Optional[int] = None
    config: Optional[dict] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class AdminCreateApiKeyRequest(_BaseModel):
    model_id: str
    api_key: str = Field(..., min_length=10)


class AdminUpdateUserRequest(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_]+$")
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(None, min_length=8, max_length=128)
    status: Optional[str] = Field(None, pattern=r"^(active|disabled)$")
    role: Optional[str] = Field(None, pattern=r"^(user|admin)$")

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        if v is not None:
            return _validate_password_strength(v)
        return v


class AdminToggleApiKeyRequest(BaseModel):
    is_active: Optional[bool] = None


class InviteCodeResponse(BaseModel):
    id: str
    code: str
    status: str
    used_by: Optional[str] = None
    used_at: Optional[UtcDatetime] = None
    created_by: Optional[str] = None
    created_at: UtcDatetime

    model_config = ConfigDict(from_attributes=True)


class AdminGenerateInviteCodeRequest(BaseModel):
    count: int = Field(1, ge=1, le=50)


# ============ Common Schemas ============


# ============ Credit Package Schemas ============

class CreditPackageCreate(BaseModel):
    name: str
    credits: int
    price: float
    price_unit: str = "CNY"
    is_active: bool = True
    sort_order: int = 0

class CreditPackageUpdate(BaseModel):
    name: Optional[str] = None
    credits: Optional[int] = None
    price: Optional[float] = None
    price_unit: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None

class CreditPackageItem(BaseModel):
    id: str
    name: str
    credits: int
    price: float
    price_unit: str
    is_active: bool
    sort_order: int
    created_at: UtcDatetime
    updated_at: UtcDatetime

    model_config = ConfigDict(from_attributes=True)

class CreditPackagePublic(BaseModel):
    id: str
    name: str
    credits: int
    price: float
    price_unit: str

    model_config = ConfigDict(from_attributes=True)

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    pages: int


class MessageResponse(BaseModel):
    message: str


# ============ Prompt Suggestion Schemas ============

class PromptSuggestionCreate(_BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    prompt: str = Field(..., min_length=1)
    type: str = Field("image", pattern=r"^(image|video|all)$")
    sort_order: int = 0
    is_active: bool = True


class PromptSuggestionUpdate(_BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    prompt: Optional[str] = Field(None, min_length=1)
    type: Optional[str] = Field(None, pattern=r"^(image|video|all)$")
    sort_order: Optional[int] = None
    is_active: Optional[bool] = None


class PromptSuggestionItem(_BaseModel):
    id: str
    title: str
    prompt: str
    type: str
    sort_order: int
    is_active: bool
    created_at: UtcDatetime
    updated_at: UtcDatetime

    model_config = ConfigDict(from_attributes=True)


class PromptSuggestionPublic(_BaseModel):
    id: str
    title: str
    prompt: str
    type: str

    model_config = ConfigDict(from_attributes=True)
