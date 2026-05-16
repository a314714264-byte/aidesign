import uuid
import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.models import User, CreditLog, CreditLogReason

logger = logging.getLogger(__name__)


class WorkflowCreditService:
    @staticmethod
    async def pre_deduct(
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
            reason=CreditLogReason.workflow_generate,
            related_id=related_id,
            remark=remark or "工作流执行预扣积分",
        )
        db.add(log)
        await db.flush()

    @staticmethod
    async def refund(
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
            logger.warning("退还积分失败，用户不存在: %s", user_id)
            return
        new_balance = row[0]

        log = CreditLog(
            id=str(uuid.uuid4()),
            user_id=user_id,
            change_amount=amount,
            balance_after=new_balance,
            reason=CreditLogReason.workflow_generate_refund,
            related_id=related_id,
            remark=remark or "工作流执行失败退款",
        )
        db.add(log)
        await db.flush()


workflow_credit_service = WorkflowCreditService()
