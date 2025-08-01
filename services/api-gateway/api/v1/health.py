"""
Digital Twin Platform - Health Check Endpoints
System health monitoring and status endpoints
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
import asyncio
from datetime import datetime
from typing import Dict, Any

from core.database import get_db, check_database_health, get_pool_status
from core.redis_client import redis_client
from core.websocket_manager import websocket_manager
from core.config import settings

router = APIRouter()


@router.get("/")
async def health_check():
    """Basic health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "service": "api-gateway",
        "version": settings.APP_VERSION
    }


@router.get("/detailed")
async def detailed_health_check(db: AsyncSession = Depends(get_db)):
    """Detailed health check with all system components"""
    
    # Check all components in parallel
    checks = await asyncio.gather(
        _check_database(),
        _check_redis(),
        _check_websockets(),
        return_exceptions=True
    )
    
    database_status, redis_status, websocket_status = checks
    
    # Overall health status
    all_healthy = all([
        isinstance(database_status, dict) and database_status.get("status") == "healthy",
        isinstance(redis_status, dict) and redis_status.get("status") == "healthy",
        isinstance(websocket_status, dict) and websocket_status.get("status") == "healthy"
    ])
    
    return {
        "status": "healthy" if all_healthy else "unhealthy",
        "timestamp": datetime.utcnow().isoformat(),
        "service": "api-gateway",
        "version": settings.APP_VERSION,
        "components": {
            "database": database_status,
            "redis": redis_status,
            "websockets": websocket_status
        }
    }


@router.get("/readiness")
async def readiness_check():
    """Kubernetes readiness probe"""
    try:
        # Quick checks for essential services
        db_healthy = await check_database_health()
        redis_health = await redis_client.health_check()
        redis_healthy = redis_health.get("status") == "healthy"
        
        if db_healthy and redis_healthy:
            return {"status": "ready"}
        else:
            return {"status": "not_ready", "database": db_healthy, "redis": redis_healthy}
            
    except Exception as e:
        return {"status": "not_ready", "error": str(e)}


@router.get("/liveness")
async def liveness_check():
    """Kubernetes liveness probe"""
    return {
        "status": "alive",
        "timestamp": datetime.utcnow().isoformat()
    }


@router.get("/metrics")
async def get_metrics():
    """Application metrics for monitoring"""
    try:
        # Get database pool status
        pool_status = await get_pool_status()
        
        # Get WebSocket stats
        connection_count = websocket_manager.get_connection_count()
        channel_stats = websocket_manager.get_channel_stats()
        
        # Get Redis info
        redis_health = await redis_client.health_check()
        
        return {
            "timestamp": datetime.utcnow().isoformat(),
            "database": {
                "pool_size": pool_status.get("size", 0),
                "active_connections": pool_status.get("checked_out", 0),
                "idle_connections": pool_status.get("checked_in", 0)
            },
            "websockets": {
                "active_connections": connection_count,
                "channels": len(channel_stats),
                "total_subscriptions": sum(channel_stats.values())
            },
            "redis": {
                "connected_clients": redis_health.get("connected_clients", 0),
                "used_memory": redis_health.get("used_memory", "0"),
                "total_commands": redis_health.get("total_commands_processed", 0)
            },
            "system": {
                "service": "api-gateway",
                "version": settings.APP_VERSION,
                "debug_mode": settings.DEBUG
            }
        }
        
    except Exception as e:
        return {"error": str(e), "timestamp": datetime.utcnow().isoformat()}


async def _check_database() -> Dict[str, Any]:
    """Check database health"""
    try:
        healthy = await check_database_health()
        pool_status = await get_pool_status()
        
        return {
            "status": "healthy" if healthy else "unhealthy",
            "pool_status": pool_status,
            "url": settings.DATABASE_URL.split('@')[1] if '@' in settings.DATABASE_URL else "unknown"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }


async def _check_redis() -> Dict[str, Any]:
    """Check Redis health"""
    try:
        return await redis_client.health_check()
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }


async def _check_websockets() -> Dict[str, Any]:
    """Check WebSocket manager health"""
    try:
        return {
            "status": "healthy",
            "active_connections": websocket_manager.get_connection_count(),
            "channels": websocket_manager.get_channel_stats(),
            "broadcast_task_running": websocket_manager.broadcast_task is not None and not websocket_manager.broadcast_task.done()
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }