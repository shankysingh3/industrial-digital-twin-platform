"""
Digital Twin Platform - Database Configuration
Async PostgreSQL database setup with SQLAlchemy
"""

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import event
from typing import AsyncGenerator
import logging

from .config import settings

logger = logging.getLogger(__name__)

# Create async engine
engine = create_async_engine(
    settings.DATABASE_URL,
    pool_size=settings.DATABASE_POOL_SIZE,
    max_overflow=settings.DATABASE_MAX_OVERFLOW,
    pool_pre_ping=True,
    echo=settings.DEBUG,
)

# Create async session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
    autocommit=False,
)


# Database dependency
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Database dependency for FastAPI"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception as e:
            await session.rollback()
            logger.error(f"Database session error: {e}")
            raise
        finally:
            await session.close()


# Database connection event handlers
@event.listens_for(engine.sync_engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    """Set database pragmas on connection"""
    if "postgresql" in settings.DATABASE_URL:
        # PostgreSQL specific settings
        with dbapi_connection.cursor() as cursor:
            cursor.execute("SET timezone TO 'UTC'")
            cursor.execute("SET statement_timeout = '30s'")


@event.listens_for(engine.sync_engine, "before_create")
def receive_before_create(target, connection, **kw):
    """Log table creation"""
    logger.info("Creating database tables...")


@event.listens_for(engine.sync_engine, "after_create")
def receive_after_create(target, connection, **kw):
    """Log table creation completion"""
    logger.info("Database tables created successfully")


# Health check function
async def check_database_health() -> bool:
    """Check database connectivity"""
    try:
        async with engine.begin() as conn:
            await conn.execute("SELECT 1")
        return True
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        return False


# Database utilities
async def get_database_info() -> dict:
    """Get database information"""
    try:
        async with engine.begin() as conn:
            result = await conn.execute("""
                SELECT 
                    version() as version,
                    current_database() as database,
                    current_user as user,
                    inet_server_addr() as host,
                    inet_server_port() as port
            """)
            row = result.first()
            return {
                "version": row.version if row else "Unknown",
                "database": row.database if row else "Unknown", 
                "user": row.user if row else "Unknown",
                "host": row.host if row else "Unknown",
                "port": row.port if row else "Unknown",
                "url": settings.DATABASE_URL.split('@')[1] if '@' in settings.DATABASE_URL else "Unknown"
            }
    except Exception as e:
        logger.error(f"Failed to get database info: {e}")
        return {"error": str(e)}


# Connection pool status
async def get_pool_status() -> dict:
    """Get connection pool status"""
    pool = engine.pool
    return {
        "size": pool.size(),
        "checked_in": pool.checkedin(),
        "checked_out": pool.checkedout(),
        "overflow": pool.overflow(),
        "invalid": pool.invalid()
    }