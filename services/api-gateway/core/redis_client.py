"""
Digital Twin Platform - Redis Client
Async Redis client for caching and session management
"""

import redis.asyncio as redis
import json
import logging
from typing import Any, Optional, Union, Dict, List
from datetime import timedelta

from .config import settings

logger = logging.getLogger(__name__)


class RedisClient:
    """Async Redis client wrapper"""
    
    def __init__(self):
        self.redis_pool = None
        self.session_db = None
        self.cache_db = None
        
    async def initialize(self):
        """Initialize Redis connections"""
        try:
            # Create connection pool
            self.redis_pool = redis.ConnectionPool.from_url(
                settings.REDIS_URL,
                decode_responses=True,
                max_connections=20,
                retry_on_timeout=True
            )
            
            # Create database connections
            self.session_db = redis.Redis(
                connection_pool=self.redis_pool,
                db=settings.REDIS_DB_SESSIONS
            )
            
            self.cache_db = redis.Redis(
                connection_pool=self.redis_pool,
                db=settings.REDIS_DB_CACHE
            )
            
            # Test connections
            await self.session_db.ping()
            await self.cache_db.ping()
            
            logger.info("Redis connections initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize Redis: {e}")
            raise
    
    async def close(self):
        """Close Redis connections"""
        try:
            if self.session_db:
                await self.session_db.close()
            if self.cache_db:
                await self.cache_db.close()
            if self.redis_pool:
                await self.redis_pool.disconnect()
            logger.info("Redis connections closed")
        except Exception as e:
            logger.error(f"Error closing Redis connections: {e}")
    
    # Session Management
    async def set_session(self, session_id: str, data: Dict[str, Any], expire: int = None) -> bool:
        """Store session data"""
        try:
            expire = expire or settings.REDIS_EXPIRE_SESSIONS
            serialized_data = json.dumps(data, default=str)
            await self.session_db.setex(
                f"session:{session_id}",
                expire,
                serialized_data
            )
            return True
        except Exception as e:
            logger.error(f"Failed to set session {session_id}: {e}")
            return False
    
    async def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve session data"""
        try:
            data = await self.session_db.get(f"session:{session_id}")
            if data:
                return json.loads(data)
            return None
        except Exception as e:
            logger.error(f"Failed to get session {session_id}: {e}")
            return None
    
    async def delete_session(self, session_id: str) -> bool:
        """Delete session data"""
        try:
            result = await self.session_db.delete(f"session:{session_id}")
            return result > 0
        except Exception as e:
            logger.error(f"Failed to delete session {session_id}: {e}")
            return False
    
    async def extend_session(self, session_id: str, expire: int = None) -> bool:
        """Extend session expiration"""
        try:
            expire = expire or settings.REDIS_EXPIRE_SESSIONS
            result = await self.session_db.expire(
                f"session:{session_id}",
                expire
            )
            return result
        except Exception as e:
            logger.error(f"Failed to extend session {session_id}: {e}")
            return False
    
    # Caching
    async def set_cache(self, key: str, value: Any, expire: int = None) -> bool:
        """Set cache value"""
        try:
            expire = expire or settings.REDIS_EXPIRE_CACHE
            serialized_value = json.dumps(value, default=str)
            await self.cache_db.setex(
                f"cache:{key}",
                expire,
                serialized_value
            )
            return True
        except Exception as e:
            logger.error(f"Failed to set cache {key}: {e}")
            return False
    
    async def get_cache(self, key: str) -> Optional[Any]:
        """Get cache value"""
        try:
            data = await self.cache_db.get(f"cache:{key}")
            if data:
                return json.loads(data)
            return None
        except Exception as e:
            logger.error(f"Failed to get cache {key}: {e}")
            return None
    
    async def delete_cache(self, key: str) -> bool:
        """Delete cache value"""
        try:
            result = await self.cache_db.delete(f"cache:{key}")
            return result > 0
        except Exception as e:
            logger.error(f"Failed to delete cache {key}: {e}")
            return False
    
    async def clear_cache_pattern(self, pattern: str) -> int:
        """Clear cache keys matching pattern"""
        try:
            keys = await self.cache_db.keys(f"cache:{pattern}")
            if keys:
                return await self.cache_db.delete(*keys)
            return 0
        except Exception as e:
            logger.error(f"Failed to clear cache pattern {pattern}: {e}")
            return 0
    
    # Real-time data for WebSocket
    async def publish_realtime(self, channel: str, data: Dict[str, Any]) -> bool:
        """Publish real-time data to channel"""
        try:
            serialized_data = json.dumps(data, default=str)
            await self.cache_db.publish(f"realtime:{channel}", serialized_data)
            return True
        except Exception as e:
            logger.error(f"Failed to publish to channel {channel}: {e}")
            return False
    
    async def subscribe_realtime(self, channels: List[str]):
        """Subscribe to real-time channels"""
        try:
            pubsub = self.cache_db.pubsub()
            formatted_channels = [f"realtime:{channel}" for channel in channels]
            await pubsub.subscribe(*formatted_channels)
            return pubsub
        except Exception as e:
            logger.error(f"Failed to subscribe to channels {channels}: {e}")
            return None
    
    # Rate limiting
    async def check_rate_limit(self, key: str, limit: int, window: int) -> tuple[bool, int]:
        """Check rate limit using sliding window"""
        try:
            current_time = int(time.time())
            pipe = self.cache_db.pipeline()
            
            # Remove old entries
            pipe.zremrangebyscore(f"rate_limit:{key}", 0, current_time - window)
            
            # Count current requests
            pipe.zcard(f"rate_limit:{key}")
            
            # Add current request
            pipe.zadd(f"rate_limit:{key}", {str(current_time): current_time})
            
            # Set expiration
            pipe.expire(f"rate_limit:{key}", window)
            
            results = await pipe.execute()
            current_requests = results[1]
            
            return current_requests < limit, current_requests
            
        except Exception as e:
            logger.error(f"Failed to check rate limit for {key}: {e}")
            return True, 0  # Allow on error
    
    # Health check
    async def health_check(self) -> Dict[str, Any]:
        """Redis health check"""
        try:
            # Test session DB
            session_ping = await self.session_db.ping()
            
            # Test cache DB  
            cache_ping = await self.cache_db.ping()
            
            # Get info
            info = await self.cache_db.info()
            
            return {
                "status": "healthy" if session_ping and cache_ping else "unhealthy",
                "session_db": session_ping,
                "cache_db": cache_ping,
                "version": info.get("redis_version"),
                "connected_clients": info.get("connected_clients"),
                "used_memory": info.get("used_memory_human"),
                "total_commands_processed": info.get("total_commands_processed")
            }
        except Exception as e:
            logger.error(f"Redis health check failed: {e}")
            return {
                "status": "unhealthy",
                "error": str(e)
            }


# Global Redis client instance
redis_client = RedisClient()