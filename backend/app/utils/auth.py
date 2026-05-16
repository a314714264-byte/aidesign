from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import settings
import uuid
import hashlib
import threading

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

_revoked_tokens: dict[str, float] = {}
_revoked_lock = threading.Lock()
_sse_tickets: dict[str, dict] = {}
_sse_lock = threading.Lock()

_REVOKED_TTL = 86400 * 2
_SSE_TTL = 300
_last_revoked_cleanup = 0.0
_REVOKED_CLEANUP_INTERVAL = 300.0  # 每 5 分钟清理一次


def _cleanup_revoked():
    now = datetime.now(timezone.utc).timestamp()
    expired = [jti for jti, ts in _revoked_tokens.items() if now - ts > _REVOKED_TTL]
    for jti in expired:
        del _revoked_tokens[jti]


def _cleanup_sse_tickets():
    now = datetime.now(timezone.utc).timestamp()
    expired = [tid for tid, data in _sse_tickets.items() if now - data.get("created_at", 0) > _SSE_TTL]
    for tid in expired:
        del _sse_tickets[tid]


def create_sse_ticket(user_id: str, run_id: str) -> str:
    ticket_id = str(uuid.uuid4())
    with _sse_lock:
        _cleanup_sse_tickets()
        _sse_tickets[ticket_id] = {
            "user_id": user_id,
            "run_id": run_id,
            "created_at": datetime.now(timezone.utc).timestamp(),
        }
    return ticket_id


def verify_sse_ticket(ticket_id: str, run_id: str) -> dict:
    with _sse_lock:
        ticket = _sse_tickets.pop(ticket_id, None)
    if not ticket:
        raise HTTPException(status_code=401, detail="无效或已使用的 SSE Ticket")
    if ticket["run_id"] != run_id:
        raise HTTPException(status_code=403, detail="Ticket 与请求的资源不匹配")
    return ticket


def hash_password(password: str) -> str:
    pre_hashed = hashlib.sha256(password.encode('utf-8')).hexdigest()
    return pwd_context.hash(pre_hashed)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    pre_hashed = hashlib.sha256(plain_password.encode('utf-8')).hexdigest()
    return pwd_context.verify(pre_hashed, hashed_password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=settings.effective_access_token_expire_minutes))
    to_encode.update({"exp": expire, "type": "access", "jti": str(uuid.uuid4())})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.effective_refresh_token_expire_days)
    to_encode.update({"exp": expire, "type": "refresh", "jti": str(uuid.uuid4())})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        jti = payload.get("jti")
        if jti:
            # 读操作无需锁（CPython GIL 保证 dict 读的线程安全）
            # 定期清理：只在写操作（revoke_token）中执行
            if jti in _revoked_tokens:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="令牌已失效",
                )
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="无效或过期的令牌",
            headers={"WWW-Authenticate": "Bearer"},
        )


def revoke_token(jti: str):
    global _last_revoked_cleanup
    now = datetime.now(timezone.utc).timestamp()
    if now - _last_revoked_cleanup > _REVOKED_CLEANUP_INTERVAL:
        _last_revoked_cleanup = now
        _cleanup_revoked()
    _revoked_tokens[jti] = now


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    payload = decode_token(credentials.credentials)
    if payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="令牌类型错误")
    return payload


async def get_current_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="需要管理员权限")
    return current_user
