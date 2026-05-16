from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import PromptSuggestion
from app.schemas import (
    PromptSuggestionCreate, PromptSuggestionUpdate,
    PromptSuggestionItem, PromptSuggestionPublic,
    MessageResponse,
)
from app.utils.auth import get_current_admin

admin_prompt_router = APIRouter(prefix="/api/v1/admin/prompt-suggestions", tags=["管理端-提示词推荐"])


@admin_prompt_router.get("", response_model=list[PromptSuggestionItem])
async def list_prompt_suggestions(
    type: str = None,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    stmt = select(PromptSuggestion).order_by(PromptSuggestion.sort_order, PromptSuggestion.created_at.desc())
    if type:
        stmt = stmt.where((PromptSuggestion.type == type) | (PromptSuggestion.type == "all"))
    result = await db.execute(stmt)
    return result.scalars().all()


@admin_prompt_router.post("", response_model=PromptSuggestionItem)
async def create_prompt_suggestion(
    data: PromptSuggestionCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    item = PromptSuggestion(
        title=data.title,
        prompt=data.prompt,
        type=data.type,
        sort_order=data.sort_order,
        is_active=data.is_active,
    )
    db.add(item)
    await db.flush()
    await db.refresh(item)
    return item


@admin_prompt_router.put("/{item_id}", response_model=PromptSuggestionItem)
async def update_prompt_suggestion(
    item_id: str,
    data: PromptSuggestionUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    stmt = select(PromptSuggestion).where(PromptSuggestion.id == item_id)
    result = await db.execute(stmt)
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="提示词推荐不存在")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(item, key, value)
    await db.flush()
    await db.refresh(item)
    return item


@admin_prompt_router.delete("/{item_id}", response_model=MessageResponse)
async def delete_prompt_suggestion(
    item_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    stmt = select(PromptSuggestion).where(PromptSuggestion.id == item_id)
    result = await db.execute(stmt)
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="提示词推荐不存在")
    await db.delete(item)
    return MessageResponse(message="删除成功")


public_prompt_router = APIRouter(prefix="/api/v1/prompt-suggestions", tags=["提示词推荐"])


@public_prompt_router.get("", response_model=list[PromptSuggestionPublic])
async def get_public_prompt_suggestions(
    type: str = "image",
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(PromptSuggestion)
        .where(PromptSuggestion.is_active.is_(True))
        .where((PromptSuggestion.type == type) | (PromptSuggestion.type == "all"))
        .order_by(PromptSuggestion.sort_order, PromptSuggestion.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()
