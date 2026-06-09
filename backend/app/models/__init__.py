from app.database import Base
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Float, Text, JSON
from datetime import datetime, timezone
import uuid
import enum


def _utcnow():
    return datetime.now(timezone.utc)


class UserRole(str, enum.Enum):
    user = "user"
    admin = "admin"


class UserStatus(str, enum.Enum):
    active = "active"
    disabled = "disabled"


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    avatar_url = Column(String(500), nullable=True)
    credits = Column(Integer, default=0, nullable=False)
    role = Column(String(20), default=UserRole.user.value, nullable=False)
    status = Column(String(20), default=UserStatus.active.value, nullable=False)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class GenerationStatus(str, enum.Enum):
    pending = "pending"
    queued = "queued"
    processing = "processing"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class GalleryStatus(str, enum.Enum):
    featured = "featured"
    excellent = "excellent"
    good = "good"


class Generation(Base):
    __tablename__ = "generations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    model_id = Column(String(36), nullable=False, index=True)
    type = Column(String(20), nullable=False)
    task_id = Column(String(255), nullable=True)
    prompt = Column(Text, nullable=False)
    negative_prompt = Column(Text, nullable=True)
    params = Column(JSON, default=dict, nullable=False)
    status = Column(String(20), default=GenerationStatus.pending.value, nullable=False)
    result_url = Column(Text, nullable=True)
    result_urls = Column(JSON, default=list, nullable=True)
    metadata_ = Column("metadata", JSON, default=dict, nullable=True)
    error_message = Column(Text, nullable=True)
    cost_credits = Column(Integer, default=0, nullable=False)
    progress = Column(String(20), default="0%", nullable=True)
    gallery_status = Column(String(20), nullable=True, index=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)


class CreditPackage(Base):
    __tablename__ = "credit_packages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)
    credits = Column(Integer, nullable=False)
    price = Column(Float, nullable=False)
    price_unit = Column(String(10), default="CNY", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class AIModel(Base):
    __tablename__ = "ai_models"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)
    provider = Column(String(50), nullable=False)
    type = Column(String(20), nullable=False)
    description = Column(Text, nullable=True)
    icon_url = Column(String(500), nullable=True)
    base_cost = Column(Integer, default=0, nullable=False)
    config = Column(JSON, default=dict, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class ApiKey(Base):
    __tablename__ = "api_keys"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    model_id = Column(String(36), nullable=False, index=True)
    encrypted_key = Column(Text, nullable=False)
    iv = Column(String(64), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class InviteCodeStatus(str, enum.Enum):
    unused = "unused"
    used = "used"


class InviteCode(Base):
    __tablename__ = "invite_codes"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    code = Column(String(32), unique=True, nullable=False, index=True)
    status = Column(String(20), default=InviteCodeStatus.unused.value, nullable=False)
    used_by = Column(String(36), nullable=True)
    used_at = Column(DateTime, nullable=True)
    created_by = Column(String(36), nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class CreditLogReason(str, enum.Enum):
    register = "register"
    admin_recharge = "admin_recharge"
    generate = "generate"
    generate_refund = "generate_refund"
    daily_sign = "daily_sign"
    workflow_generate = "workflow_generate"
    workflow_generate_refund = "workflow_generate_refund"


class CreditLog(Base):
    __tablename__ = "credit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    change_amount = Column(Integer, nullable=False)
    balance_after = Column(Integer, nullable=False)
    reason = Column(String(50), nullable=False)
    related_id = Column(String(36), nullable=True)
    operator_id = Column(String(36), nullable=True)
    remark = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class PromptSuggestion(Base):
    __tablename__ = "prompt_suggestions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(100), nullable=False)
    prompt = Column(Text, nullable=False)
    type = Column(String(20), default="image", nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class WorkflowTemplate(Base):
    __tablename__ = "workflow_templates"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    cover_image = Column(String(500), nullable=True)
    workflow_json = Column(Text, nullable=False)
    form_schema = Column(Text, nullable=True)
    input_nodes = Column(Text, nullable=True)
    output_nodes = Column(Text, nullable=True)
    is_public = Column(Boolean, default=False)
    status = Column(String(20), default="draft")
    run_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class WorkflowRun(Base):
    __tablename__ = "workflow_runs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    template_id = Column(String(36), nullable=False, index=True)
    user_id = Column(String(36), nullable=False, index=True)
    input_data = Column(Text, nullable=True)
    status = Column(String(20), default="pending")
    prompt_id = Column(String(100), nullable=True)
    result_data = Column(Text, nullable=True)
    credits_consumed = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class WorkflowPermission(Base):
    __tablename__ = "workflow_permissions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    workflow_id = Column(String(36), nullable=False, index=True)
    user_id = Column(String(36), nullable=False, index=True)
    granted_by = Column(String(36), nullable=False)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class WorkflowPricing(Base):
    __tablename__ = "workflow_pricings"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    template_id = Column(String(36), nullable=False, unique=True)
    credits_per_run = Column(Integer, default=1)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class SystemConfig(Base):
    __tablename__ = "system_configs"

    key = Column(String(100), primary_key=True)
    value = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)


class AdminAuditLog(Base):
    __tablename__ = "admin_audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    admin_id = Column(String(36), nullable=False)
    action = Column(String(100), nullable=False)
    target_type = Column(String(50), nullable=False)
    target_id = Column(String(100), nullable=True)
    detail = Column(Text, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
