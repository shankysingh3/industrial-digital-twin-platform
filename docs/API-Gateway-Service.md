# API Gateway Service Documentation

## 🚪 Service Overview

The **API Gateway** serves as the central entry point for all client requests in the Digital Twin Platform. Built with **FastAPI**, it handles authentication, request routing, WebSocket management, and provides a unified API interface for the frontend application.

**Port**: 8001  
**Technology**: FastAPI + Python 3.11  
**Container**: `dt_api_gateway`

## 🏗️ Architecture & Responsibilities

### **Core Functions**
1. **Request Routing** - Routes requests to appropriate microservices
2. **Authentication** - JWT token validation and user session management
3. **WebSocket Management** - Real-time connection handling
4. **Rate Limiting** - API throttling and abuse prevention
5. **Response Caching** - Redis-based response caching
6. **API Documentation** - Auto-generated OpenAPI docs

### **Service Dependencies**
- **PostgreSQL** - User authentication data
- **Redis** - Session storage and caching
- **Kafka** - Event publishing
- **Backend Services** - Proxying requests

## 📚 Tech Stack & Libraries

### **Core Framework**
```python
# requirements.txt (inferred from typical FastAPI gateway)
fastapi==0.104.1              # Web framework
uvicorn[standard]==0.24.0     # ASGI server
pydantic==2.5.0               # Data validation
pydantic-settings==2.1.0     # Configuration management
```

### **Authentication & Security**
```python
python-jose[cryptography]==3.3.0    # JWT token handling
passlib[bcrypt]==1.7.4              # Password hashing
python-multipart==0.0.6             # Form data parsing
```

### **Database & Caching**
```python
sqlalchemy[asyncio]==2.0.23    # Database ORM
asyncpg==0.29.0               # PostgreSQL async driver
redis==5.0.1                  # Redis client
```

### **Communication**
```python
httpx==0.25.2                 # HTTP client for service communication
websockets==12.0              # WebSocket support
aiokafka==0.10.0              # Kafka integration
```

## 🔧 Configuration

### **Environment Variables**
```bash
# Database Configuration
DATABASE_URL=postgresql+asyncpg://dtuser:dtpassword@postgres:5432/digital_twin
REDIS_URL=redis://redis:6379

# Kafka Configuration
KAFKA_BOOTSTRAP_SERVERS=kafka:29092

# Security Configuration
SECRET_KEY=your-secret-key-here
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Service URLs (for proxying)
ASSET_SERVICE_URL=http://asset-service:8000
ALERT_SERVICE_URL=http://alert-service:8000
DATA_INGESTION_URL=http://data-ingestion:8000
```

### **Service Configuration Class**
```python
# core/config.py
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Database
    database_url: str
    redis_url: str
    
    # Security
    secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # Kafka
    kafka_bootstrap_servers: str
    
    # Service URLs
    asset_service_url: str = "http://asset-service:8000"
    alert_service_url: str = "http://alert-service:8000"
    
    class Config:
        env_file = ".env"

settings = Settings()
```

## 🛣️ API Routes & Endpoints

### **Authentication Endpoints**
```python
# api/v1/auth.py

@router.post("/auth/login")
async def login(credentials: LoginRequest):
    """User authentication with JWT token generation"""
    # Returns: {"access_token": "...", "token_type": "bearer"}

@router.post("/auth/refresh")
async def refresh_token(token: RefreshTokenRequest):
    """Refresh expired JWT tokens"""

@router.get("/auth/me")
async def get_current_user(current_user: User = Depends(get_current_user)):
    """Get current user information"""

@router.post("/auth/logout")
async def logout(token: str = Depends(oauth2_scheme)):
    """Invalidate JWT token"""
```

### **Health Check Endpoints**
```python
# api/v1/health.py

@router.get("/health")
async def health_check():
    """Service health status"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow(),
        "version": "1.0.0",
        "services": {
            "database": await check_database_health(),
            "redis": await check_redis_health(),
            "kafka": await check_kafka_health()
        }
    }

@router.get("/health/detailed")
async def detailed_health_check():
    """Detailed health check including downstream services"""
```

### **Proxy Endpoints**
```python
# api/v1/proxy.py

@router.api_route("/assets/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def proxy_to_asset_service(path: str, request: Request):
    """Proxy requests to Asset Service"""

@router.api_route("/alerts/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def proxy_to_alert_service(path: str, request: Request):
    """Proxy requests to Alert Service"""
```

## 🔐 Authentication Flow

### **JWT Token Authentication**
```python
# core/auth.py
from jose import JWTError, jwt
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.secret_key, algorithm=settings.jwt_algorithm)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.jwt_algorithm])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await get_user_by_username(username)
    if user is None:
        raise credentials_exception
    return user
```

### **Session Management with Redis**
```python
# core/redis_client.py
import redis.asyncio as redis

class RedisManager:
    def __init__(self, redis_url: str):
        self.redis = redis.from_url(redis_url)
    
    async def set_session(self, session_id: str, user_data: dict, expire: int = 1800):
        """Store user session data"""
        await self.redis.setex(f"session:{session_id}", expire, json.dumps(user_data))
    
    async def get_session(self, session_id: str):
        """Retrieve user session data"""
        data = await self.redis.get(f"session:{session_id}")
        return json.loads(data) if data else None
    
    async def delete_session(self, session_id: str):
        """Remove user session"""
        await self.redis.delete(f"session:{session_id}")
```

## 🌐 WebSocket Management

### **WebSocket Connection Handler**
```python
# core/websocket_manager.py
from fastapi import WebSocket
from typing import Dict, List

class WebSocketManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
    
    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
    
    async def send_personal_message(self, message: str, user_id: str):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                await connection.send_text(message)
    
    async def broadcast(self, message: str):
        for user_connections in self.active_connections.values():
            for connection in user_connections:
                await connection.send_text(message)

# WebSocket endpoint
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await websocket_manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            await websocket_manager.send_personal_message(f"Echo: {data}", user_id)
    except WebSocketDisconnect:
        websocket_manager.disconnect(websocket, user_id)
```

## 📊 Request Routing & Proxying

### **Service Proxy Implementation**
```python
# core/proxy.py
import httpx
from fastapi import Request, Response

class ServiceProxy:
    def __init__(self):
        self.client = httpx.AsyncClient(timeout=30.0)
        self.service_urls = {
            "assets": settings.asset_service_url,
            "alerts": settings.alert_service_url,
            "data-ingestion": settings.data_ingestion_url,
        }
    
    async def proxy_request(self, service: str, path: str, request: Request):
        base_url = self.service_urls.get(service)
        if not base_url:
            raise HTTPException(404, f"Service {service} not found")
        
        url = f"{base_url}/{path}"
        
        # Forward headers (excluding host)
        headers = dict(request.headers)
        headers.pop("host", None)
        
        # Make request to downstream service
        response = await self.client.request(
            method=request.method,
            url=url,
            headers=headers,
            content=await request.body(),
            params=request.query_params
        )
        
        return Response(
            content=response.content,
            status_code=response.status_code,
            headers=dict(response.headers)
        )
```

## 🔄 Middleware Configuration

### **CORS Middleware**
```python
# main.py
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001", "http://localhost:80"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### **Rate Limiting Middleware**
```python
# middleware/rate_limit.py
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["100/minute"]
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

@app.get("/api/v1/assets")
@limiter.limit("30/minute")
async def get_assets(request: Request):
    # API endpoint with rate limiting
    pass
```

## 🚨 Troubleshooting Guide

### **1. Service Won't Start**
```bash
# Check logs
docker-compose logs api-gateway

# Common issues:
# - Database connection failed
# - Redis connection failed
# - Port already in use
```

**Solution:**
```bash
# Check database connectivity
docker exec dt_postgres pg_isready -U dtuser

# Check Redis connectivity  
docker exec dt_redis redis-cli ping

# Check port availability
netstat -tulpn | grep 8001
```

### **2. Authentication Issues**

**Symptoms:**
- JWT tokens not working
- Users can't login
- Token expiration errors

**Debug Steps:**
```python
# Check JWT secret key
print(settings.secret_key)  # Should not be empty

# Verify token payload
from jose import jwt
decoded = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
print(decoded)

# Check Redis session storage
docker exec dt_redis redis-cli keys "session:*"
```

### **3. Proxy Requests Failing**

**Symptoms:**
- 502 Bad Gateway errors
- Timeouts on downstream services
- Service not found errors

**Debug Steps:**
```bash
# Check downstream service health
curl http://asset-service:8000/health
curl http://alert-service:8000/health

# Check Docker network connectivity
docker exec dt_api_gateway ping asset-service
docker exec dt_api_gateway ping alert-service
```

### **4. WebSocket Connection Issues**

**Symptoms:**
- WebSocket connections dropping
- Real-time updates not working
- Connection refused errors

**Debug Steps:**
```python
# Check WebSocket endpoint
async def test_websocket():
    uri = "ws://localhost:8001/ws/test-user"
    async with websockets.connect(uri) as websocket:
        await websocket.send("test message")
        response = await websocket.recv()
        print(response)

# Check active connections
print(websocket_manager.active_connections)
```

### **5. High Memory Usage**

**Symptoms:**
- Service consuming too much RAM
- Out of memory errors
- Slow response times

**Solutions:**
```python
# Monitor memory usage
import psutil
process = psutil.Process()
print(f"Memory usage: {process.memory_info().rss / 1024 / 1024:.2f} MB")

# Implement connection pooling
# Limit concurrent requests
# Add response caching with TTL
```

## 📈 Performance Optimization

### **1. Connection Pooling**
```python
# Database connection pool
from sqlalchemy.pool import StaticPool

engine = create_async_engine(
    settings.database_url,
    poolclass=StaticPool,
    pool_size=20,
    max_overflow=30,
    pool_timeout=30,
    pool_recycle=3600
)
```

### **2. Response Caching**
```python
# Redis caching decorator
from functools import wraps

def cache_response(expire_time: int = 300):
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            cache_key = f"cache:{func.__name__}:{hash(str(args) + str(kwargs))}"
            
            # Try to get from cache
            cached = await redis_client.get(cache_key)
            if cached:
                return json.loads(cached)
            
            # Execute function and cache result
            result = await func(*args, **kwargs)
            await redis_client.setex(cache_key, expire_time, json.dumps(result))
            return result
        return wrapper
    return decorator

@app.get("/api/v1/assets")
@cache_response(expire_time=300)  # 5 minutes cache
async def get_assets():
    # Expensive operation
    pass
```

### **3. Async Request Handling**
```python
# Concurrent request processing
import asyncio
from concurrent.futures import ThreadPoolExecutor

executor = ThreadPoolExecutor(max_workers=10)

async def process_concurrent_requests(requests):
    tasks = [process_single_request(req) for req in requests]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return results
```

## 📊 Monitoring & Metrics

### **Health Check Implementation**
```python
# Comprehensive health check
async def check_system_health():
    health_status = {
        "status": "healthy",
        "checks": {
            "database": await check_database_connection(),
            "redis": await check_redis_connection(),
            "kafka": await check_kafka_connection(),
            "downstream_services": await check_downstream_services()
        },
        "metrics": {
            "active_connections": len(websocket_manager.active_connections),
            "memory_usage": get_memory_usage(),
            "response_time": await measure_response_time()
        }
    }
    
    # Determine overall health
    if any(check["status"] != "healthy" for check in health_status["checks"].values()):
        health_status["status"] = "unhealthy"
    
    return health_status
```

### **Logging Configuration**
```python
# logging_config.py
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.FileHandler("api_gateway.log"),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger("api_gateway")

# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    logger.info(f"{request.method} {request.url.path} - {response.status_code} - {process_time:.3f}s")
    return response
```

---

**Service Version**: 1.0.0  
**FastAPI Version**: 0.104.1  
**Python Version**: 3.11+  
**Last Updated**: January 2025