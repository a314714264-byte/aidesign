import logging
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import event, text, inspect
from sqlalchemy.orm import DeclarativeBase
from app.config import settings

logger = logging.getLogger(__name__)

_engine_kwargs = {"echo": False}
if not settings.is_sqlite:
    _engine_kwargs.update(
        pool_size=10,
        max_overflow=20,
        pool_recycle=3600,
        pool_pre_ping=True,
    )

engine = create_async_engine(settings.DATABASE_URL, **_engine_kwargs)


if settings.is_sqlite:
    @event.listens_for(engine.sync_engine, "connect")
    def _set_sqlite_pragmas(dbapi_conn, connection_record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA busy_timeout=5000")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
    logger.info("SQLite 生产加固: WAL 模式, busy_timeout=5000ms, foreign_keys=ON")
else:
    logger.info("PostgreSQL 连接池: pool_size=10, max_overflow=20, pool_recycle=3600s")


async_session = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def init_db():
    from app.models import Base
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with engine.begin() as conn:
        if settings.is_sqlite:
            result = await conn.run_sync(lambda sync_conn: sync_conn.execute(
                text("PRAGMA table_info(generations)")
            ))
            existing_columns = {row[1] for row in result}
            if "metadata" not in existing_columns:
                await conn.run_sync(lambda sync_conn: sync_conn.execute(
                    text("ALTER TABLE generations ADD COLUMN metadata JSON")
                ))
                logger.info("已自动添加 generations.metadata 列")
            if "gallery_status" not in existing_columns:
                await conn.run_sync(lambda sync_conn: sync_conn.execute(
                    text("ALTER TABLE generations ADD COLUMN gallery_status VARCHAR(20)")
                ))
                logger.info("已自动添加 generations.gallery_status 列")
        else:
            def _check_and_add_column(sync_conn):
                insp = inspect(sync_conn)
                if "generations" in insp.get_table_names():
                    columns = {col["name"] for col in insp.get_columns("generations")}
                    if "metadata" not in columns:
                        sync_conn.execute(
                            text("ALTER TABLE generations ADD COLUMN metadata JSONB")
                        )
                    if "gallery_status" not in columns:
                        sync_conn.execute(
                            text("ALTER TABLE generations ADD COLUMN gallery_status VARCHAR(20)")
                        )
            await conn.run_sync(_check_and_add_column)
