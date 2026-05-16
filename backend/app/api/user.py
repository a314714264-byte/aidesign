from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.schemas import UserProfile, UpdateProfileRequest, ChangePasswordRequest, CreditBalanceResponse, CreditLogResponse, PaginatedResponse, MessageResponse
from app.utils.auth import get_current_user, verify_password, hash_password
from app.models import User, CreditLog

router = APIRouter(prefix="/api/v1/user", tags=["用户"])


@router.get("/profile", response_model=UserProfile)
async def get_profile(current_user: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(User.id == current_user["sub"])
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return user


@router.put("/profile", response_model=UserProfile)
async def update_profile(
    request: UpdateProfileRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(User).where(User.id == current_user["sub"])
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    if request.username is not None and request.username != user.username:
        existing_stmt = select(User).where(User.username == request.username, User.id != user.id)
        existing_result = await db.execute(existing_stmt)
        if existing_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="用户名已被占用")
        user.username = request.username

    if request.avatar_url is not None:
        user.avatar_url = request.avatar_url

    await db.commit()
    await db.refresh(user)
    return user


@router.get("/credits", response_model=CreditBalanceResponse)
async def get_credits(current_user: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    stmt = select(User.credits).where(User.id == current_user["sub"])
    result = await db.execute(stmt)
    credits = result.scalar_one()
    return CreditBalanceResponse(credits=credits)


@router.get("/credit-logs", response_model=PaginatedResponse)
async def get_credit_logs(
    page: int = 1,
    page_size: int = 20,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = current_user["sub"]
    offset = (page - 1) * page_size

    count_stmt = select(func.count()).select_from(CreditLog).where(CreditLog.user_id == user_id)
    total = (await db.execute(count_stmt)).scalar_one()

    stmt = (
        select(CreditLog)
        .where(CreditLog.user_id == user_id)
        .order_by(CreditLog.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    result = await db.execute(stmt)
    logs = result.scalars().all()

    return PaginatedResponse(
        items=[CreditLogResponse.model_validate(log) for log in logs],
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


@router.put("/password", response_model=MessageResponse)
async def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(User).where(User.id == current_user["sub"])
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    if not verify_password(request.old_password, user.password_hash):
        raise HTTPException(status_code=400, detail="旧密码错误")

    user.password_hash = hash_password(request.new_password)
    await db.commit()
    return MessageResponse(message="密码修改成功")
