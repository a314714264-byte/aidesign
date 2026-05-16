from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from app.database import get_db
from app.models import CreditPackage
from app.schemas import CreditPackageCreate, CreditPackageUpdate, CreditPackageItem, CreditPackagePublic
from app.utils.auth import get_current_admin, get_current_user

router = APIRouter(prefix="/api/v1", tags=["积分套餐"])


@router.get("/credit-packages", response_model=list[CreditPackagePublic])
async def list_public_packages(db: AsyncSession = Depends(get_db)):
    stmt = (
        select(CreditPackage)
        .where(CreditPackage.is_active.is_(True))
        .order_by(CreditPackage.sort_order, CreditPackage.price)
    )
    result = await db.execute(stmt)
    packages = result.scalars().all()
    return packages


@router.get("/admin/credit-packages", response_model=list[CreditPackageItem])
async def list_admin_packages(
    _=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(CreditPackage).order_by(CreditPackage.sort_order, CreditPackage.price)
    result = await db.execute(stmt)
    packages = result.scalars().all()
    return packages


@router.post("/admin/credit-packages", response_model=CreditPackageItem)
async def create_package(
    data: CreditPackageCreate,
    _=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    pkg = CreditPackage(**data.model_dump())
    db.add(pkg)
    await db.commit()
    await db.refresh(pkg)
    return pkg


@router.put("/admin/credit-packages/{package_id}", response_model=CreditPackageItem)
async def update_package(
    package_id: str,
    data: CreditPackageUpdate,
    _=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(CreditPackage).where(CreditPackage.id == package_id)
    result = await db.execute(stmt)
    pkg = result.scalar_one_or_none()
    if not pkg:
        raise HTTPException(status_code=404, detail="套餐不存在")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(pkg, key, value)

    await db.commit()
    await db.refresh(pkg)
    return pkg


@router.delete("/admin/credit-packages/{package_id}")
async def delete_package(
    package_id: str,
    _=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(CreditPackage).where(CreditPackage.id == package_id)
    result = await db.execute(stmt)
    pkg = result.scalar_one_or_none()
    if not pkg:
        raise HTTPException(status_code=404, detail="套餐不存在")

    await db.delete(pkg)
    await db.commit()
    return {"message": "已删除"}
