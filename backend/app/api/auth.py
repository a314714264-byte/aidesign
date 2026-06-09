from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from app.database import get_db
from app.schemas import RegisterRequest, LoginRequest, TokenResponse, RefreshTokenRequest, MessageResponse
from app.models import SystemConfig
from app.utils.auth import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token, revoke_token
)
from app.utils.datetime_utils import to_utc_iso

_login_failures: dict[str, list[float]] = {}
_MAX_LOGIN_FAILURES = 5
_LOGIN_LOCKOUT_SECONDS = 900
_last_login_cleanup = 0.0
_LOGIN_CLEANUP_INTERVAL = 300.0  # 每 5 分钟清理一次


def _check_login_lockout(key: str):
    import time
    global _last_login_cleanup
    now = time.time()

    # 定期清理所有过期的失败记录
    if now - _last_login_cleanup > _LOGIN_CLEANUP_INTERVAL:
        _last_login_cleanup = now
        expired_keys = [
            k for k, failures in _login_failures.items()
            if not failures or now - failures[-1] > _LOGIN_LOCKOUT_SECONDS
        ]
        for k in expired_keys:
            del _login_failures[k]

    failures = _login_failures.get(key, [])
    failures = [t for t in failures if now - t < _LOGIN_LOCKOUT_SECONDS]
    _login_failures[key] = failures
    if len(failures) >= _MAX_LOGIN_FAILURES:
        remaining = int(failures[0] + _LOGIN_LOCKOUT_SECONDS - now)
        raise HTTPException(
            status_code=429,
            detail=f"登录失败次数过多，请 {remaining} 秒后重试",
        )

def _record_login_failure(key: str):
    import time
    if key not in _login_failures:
        _login_failures[key] = []
    _login_failures[key].append(time.time())

def _clear_login_failures(key: str):
    _login_failures.pop(key, None)
from app.models import User, UserRole, UserStatus, CreditLog, CreditLogReason, InviteCode, InviteCodeStatus
import uuid
from datetime import datetime, timezone

router = APIRouter(prefix="/api/v1/auth", tags=["认证"])


def _build_token_response(user: User) -> TokenResponse:
    role_val = user.role.value if hasattr(user.role, 'value') else user.role
    token_data = {"sub": str(user.id), "username": user.username, "role": role_val}
    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
        user={
            "id": str(user.id),
            "username": user.username,
            "email": user.email,
            "credits": user.credits,
            "role": role_val,
            "created_at": to_utc_iso(user.created_at),
        },
    )


@router.post("/register", response_model=TokenResponse)
async def register(request: RegisterRequest, db: AsyncSession = Depends(get_db)):
    invite_stmt = select(InviteCode).where(
        InviteCode.code == request.invite_code,
        InviteCode.status == InviteCodeStatus.unused.value,
    )
    invite_result = await db.execute(invite_stmt)
    invite_record = invite_result.scalar_one_or_none()
    if not invite_record:
        raise HTTPException(status_code=400, detail="邀请码无效或已被使用")

    stmt = select(User).where(
        or_(User.username == request.username, User.email == request.email)
    )
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="注册信息不可用，请更换用户名或邮箱")

    welcome_credits = 1000
    try:
        cfg_result = await db.execute(select(SystemConfig).where(SystemConfig.key == "welcome_credits"))
        cfg = cfg_result.scalar_one_or_none()
        if cfg and cfg.value:
            welcome_credits = int(cfg.value)
    except (ValueError, Exception):
        pass

    user = User(
        id=str(uuid.uuid4()),
        username=request.username,
        email=request.email,
        password_hash=hash_password(request.password),
        credits=welcome_credits,
        role=UserRole.user,
        status=UserStatus.active,
    )
    db.add(user)

    invite_record.status = InviteCodeStatus.used.value
    invite_record.used_by = user.id
    invite_record.used_at = datetime.now(timezone.utc)

    credit_log = CreditLog(
        id=str(uuid.uuid4()),
        user_id=user.id,
        change_amount=100,
        balance_after=100,
        reason=CreditLogReason.register,
        remark="新用户注册赠送",
    )
    db.add(credit_log)
    try:
        await db.commit()
    except Exception:
        await db.rollback()
        raise HTTPException(status_code=400, detail="注册信息不可用，请更换用户名或邮箱")
    await db.refresh(user)

    return _build_token_response(user)


@router.post("/login", response_model=TokenResponse)
async def login(request: LoginRequest, db: AsyncSession = Depends(get_db)):
    login_field = request.email
    _check_login_lockout(login_field)

    if "@" in login_field:
        stmt = select(User).where(User.email == login_field)
    else:
        stmt = select(User).where(User.username == login_field)

    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not verify_password(request.password, user.password_hash):
        _record_login_failure(login_field)
        raise HTTPException(status_code=401, detail="邮箱/用户名或密码错误")

    _clear_login_failures(login_field)

    if user.status == UserStatus.disabled:
        raise HTTPException(status_code=403, detail="账号已被禁用")

    role_val = user.role.value if hasattr(user.role, 'value') else user.role
    if role_val == UserRole.admin.value:
        raise HTTPException(status_code=403, detail="管理员请使用管理端登录")

    return _build_token_response(user)


@router.post("/admin-login", response_model=TokenResponse)
async def admin_login(request: LoginRequest, db: AsyncSession = Depends(get_db)):
    login_field = request.email
    _check_login_lockout(f"admin:{login_field}")

    if "@" in login_field:
        stmt = select(User).where(User.email == login_field)
    else:
        stmt = select(User).where(User.username == login_field)

    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not verify_password(request.password, user.password_hash):
        _record_login_failure(f"admin:{login_field}")
        raise HTTPException(status_code=401, detail="邮箱/用户名或密码错误")

    _clear_login_failures(f"admin:{login_field}")

    if user.status == UserStatus.disabled:
        raise HTTPException(status_code=403, detail="账号已被禁用")

    role_val = user.role.value if hasattr(user.role, 'value') else user.role
    if role_val != UserRole.admin.value:
        raise HTTPException(status_code=403, detail="仅限管理员账号登录")

    return _build_token_response(user)


@router.post("/refresh-token", response_model=TokenResponse)
async def refresh_token(request: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    payload = decode_token(request.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="令牌类型错误")

    old_jti = payload.get("jti")
    if old_jti:
        revoke_token(old_jti)

    user_id = payload.get("sub")
    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or user.status == UserStatus.disabled:
        raise HTTPException(status_code=401, detail="用户不存在或已被禁用")

    return _build_token_response(user)


@router.post("/logout", response_model=MessageResponse)
async def logout(request: Request):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
        try:
            payload = decode_token(token)
            jti = payload.get("jti")
            if jti:
                revoke_token(jti)
        except HTTPException:
            pass
    return MessageResponse(message="已成功登出")
