"""
Digital Twin Platform - API Gateway
Main FastAPI application serving as the central API gateway
"""

from fastapi import FastAPI, HTTPException, Depends, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import uvicorn
import asyncio
import json
import logging
from typing import List, Dict, Any
import time

from core.config import settings
from core.database import get_db, engine
from core.redis_client import redis_client
from core.websocket_manager import websocket_manager
from core.auth import get_current_user, authenticate_user, create_access_token
from api.v1 import auth, health, users, dashboard
from models.base import Base

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    logger.info("Starting Digital Twin Platform API Gateway")
    
    # Create database tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # Initialize Redis connection
    await redis_client.initialize()
    
    # Start background tasks
    asyncio.create_task(websocket_manager.start_broadcasting())
    
    yield
    
    # Cleanup on shutdown
    logger.info("Shutting down Digital Twin Platform API Gateway")
    await redis_client.close()


# Create FastAPI application
app = FastAPI(
    title="Digital Twin Platform API",
    description="Industrial IoT Platform for Asset Monitoring and Predictive Maintenance",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Add middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(GZipMiddleware, minimum_size=1000)


# Request timing middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    return response


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


# Include API routers
app.include_router(health.router, prefix="/health", tags=["health"])
app.include_router(auth.router, prefix="/auth", tags=["authentication"])
app.include_router(users.router, prefix="/users", tags=["users"])
app.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])


# WebSocket endpoint for real-time updates
@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    """WebSocket endpoint for real-time data streaming"""
    await websocket_manager.connect(websocket, client_id)
    try:
        while True:
            # Keep connection alive and handle incoming messages
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Handle different message types
            if message.get("type") == "subscribe":
                await websocket_manager.subscribe_to_channel(
                    client_id, message.get("channel")
                )
            elif message.get("type") == "unsubscribe":
                await websocket_manager.unsubscribe_from_channel(
                    client_id, message.get("channel")
                )
            
    except WebSocketDisconnect:
        websocket_manager.disconnect(client_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        websocket_manager.disconnect(client_id)


# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "message": "Digital Twin Platform API Gateway",
        "version": "1.0.0",
        "status": "active",
        "docs": "/docs"
    }


# Service discovery endpoints
@app.get("/services")
async def get_services():
    """Get available microservices"""
    services = {
        "api-gateway": {"url": "http://api-gateway:8000", "status": "active"},
        "asset-service": {"url": "http://asset-service:8000", "status": "active"},
        "alert-service": {"url": "http://alert-service:8000", "status": "active"},
        "data-ingestion": {"url": "http://data-ingestion:8000", "status": "active"},
        "ml-service": {"url": "http://ml-service:8000", "status": "active"},
        "notification-service": {"url": "http://notification-service:8000", "status": "active"}
    }
    return services


# Metrics endpoint for monitoring
@app.get("/metrics")
async def get_metrics():
    """Application metrics for monitoring"""
    # This would typically integrate with Prometheus
    return {
        "uptime": "active",
        "connections": websocket_manager.get_connection_count(),
        "timestamp": time.time()
    }


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )