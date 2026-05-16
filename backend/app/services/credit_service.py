import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.models import User, CreditLog, CreditLogReason, AIModel


class CreditService:
    @staticmethod
    async def deduct_credits(
        db: AsyncSession,
        user_id: str,
        amount: int,
        related_id: str = None,
        remark: str = "",
    ):
        if amount <= 0:
            raise ValueError(f"扣减金额必须为正数，当前: {amount}")

        stmt = (
            update(User)
            .where(User.id == user_id, User.credits >= amount)
            .values(credits=User.credits - amount)
            .returning(User.credits)
        )
        result = await db.execute(stmt)
        row = result.fetchone()
        if row is None:
            balance_stmt = select(User.credits).where(User.id == user_id)
            balance_result = await db.execute(balance_stmt)
            current = balance_result.scalar_one_or_none()
            if current is None:
                raise ValueError("用户不存在")
            raise ValueError(f"积分不足，需要 {amount} 积分，当前余额 {current}")

        new_balance = row[0]
        log = CreditLog(
            id=str(uuid.uuid4()),
            user_id=user_id,
            change_amount=-amount,
            balance_after=new_balance,
            reason=CreditLogReason.generate,
            related_id=related_id,
            remark=remark,
        )
        db.add(log)
        await db.flush()

    @staticmethod
    async def refund_credits(
        db: AsyncSession,
        user_id: str,
        amount: int,
        related_id: str = None,
        remark: str = "",
    ):
        if amount <= 0:
            raise ValueError(f"退还金额必须为正数，当前: {amount}")

        stmt = (
            update(User)
            .where(User.id == user_id)
            .values(credits=User.credits + amount)
            .returning(User.credits)
        )
        result = await db.execute(stmt)
        row = result.fetchone()
        if row is None:
            logger.warning(f"退还积分失败，用户不存在: {user_id}")
            return
        new_balance = row[0]

        log = CreditLog(
            id=str(uuid.uuid4()),
            user_id=user_id,
            change_amount=amount,
            balance_after=new_balance,
            reason=CreditLogReason.generate_refund,
            related_id=related_id,
            remark=remark,
        )
        db.add(log)
        await db.flush()

    @staticmethod
    async def add_credits(
        db: AsyncSession,
        user_id: str,
        amount: int,
        operator_id: str = None,
        remark: str = "",
    ):
        if amount <= 0:
            raise ValueError(f"充值金额必须为正数，当前: {amount}")

        stmt = (
            update(User)
            .where(User.id == user_id)
            .values(credits=User.credits + amount)
            .returning(User.credits)
        )
        result = await db.execute(stmt)
        row = result.fetchone()
        if row is None:
            raise ValueError("用户不存在")
        new_balance = row[0]

        log = CreditLog(
            id=str(uuid.uuid4()),
            user_id=user_id,
            change_amount=amount,
            balance_after=new_balance,
            reason=CreditLogReason.admin_recharge,
            operator_id=operator_id,
            remark=remark,
        )
        db.add(log)
        await db.flush()

    @staticmethod
    def calculate_cost(model: AIModel, params: dict) -> int:
        base_cost = model.base_cost
        config = model.config or {}
        supported_params = config.get("supported_params", {})

        # 选项中的 cost 是该参数选择的完整价格（不是增量）
        # 最终价格 = 所有选中参数价格中的最大值（至少为 base_cost）
        max_cost = base_cost
        for param_name, param_value in params.items():
            if param_name not in supported_params:
                continue
            param_config = supported_params[param_name]
            options = param_config.get("options", [])
            for option in options:
                if str(option.get("value")) == str(param_value):
                    if "cost" in option:
                        max_cost = max(max_cost, option["cost"])
                    elif "cost_multiplier" in option:
                        max_cost = max(max_cost, round(base_cost * option["cost_multiplier"]))
                    break

        return max_cost


import logging
logger = logging.getLogger(__name__)
