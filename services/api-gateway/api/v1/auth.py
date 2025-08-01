"""
Digital Twin Platform - Authentication Endpoints
User authentication and authorization
"""

from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from datetime import datetime, timedelta
import jwt
import bcrypt

from core.config import settings
from core.redis_client import redis_client

router = APIRouter()
security = HTTPBearer()


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    expires_in: int


class UserInfo(BaseModel):
    user_id: str
    username: str
    email: str
    role: str
    tenant_id: str


@router.post("/login", response_model=TokenResponse)
async def login(request: LoginRequest):
    """User authentication endpoint"""
    
    # TODO: Implement actual user verification against database
    # For now, using mock authentication
    mock_users = {
        "admin": {"password": "admin123", "user_id": "admin001", "role": "System_Admin", "email": "admin@digitaltwin.com"},
        "plant_manager": {"password": "plant123", "user_id": "plant001", "role": "Plant_Manager", "email": "plant@digitaltwin.com"},
        "operations": {"password": "ops123", "user_id": "ops001", "role": "Operations_Supervisor", "email": "ops@digitaltwin.com"}
    }
    
    if request.username not in mock_users:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    user = mock_users[request.username]
    if request.password != user["password"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Create access token
    token_data = {
        "sub": user["user_id"],
        "username": request.username,
        "role": user["role"],
        "tenant_id": "default",
        "exp": datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    }
    
    access_token = jwt.encode(token_data, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    
    # Store session in Redis
    session_data = {
        "user_id": user["user_id"],
        "username": request.username,
        "role": user["role"],
        "email": user["email"],
        "tenant_id": "default",
        "login_time": datetime.utcnow().isoformat()
    }
    
    await redis_client.set_session(
        user["user_id"],
        session_data,
        settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )


@router.post("/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """User logout endpoint"""
    try:
        # Decode token to get user info
        payload = jwt.decode(
            credentials.credentials,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        
        if user_id:
            # Remove session from Redis
            await redis_client.delete_session(user_id)
        
        return {"message": "Successfully logged out"}
        
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )


@router.get("/me", response_model=UserInfo)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Get current user information"""
    return UserInfo(
        user_id=current_user["user_id"],
        username=current_user["username"],
        email=current_user.get("email", ""),
        role=current_user["role"],
        tenant_id=current_user["tenant_id"]
    )


@router.post("/refresh")
async def refresh_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Refresh access token"""
    try:
        # Decode current token
        payload = jwt.decode(
            credentials.credentials,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        
        user_id = payload.get("sub")
        username = payload.get("username")
        role = payload.get("role")
        tenant_id = payload.get("tenant_id")
        
        # Check if session exists in Redis
        session_data = await redis_client.get_session(user_id)
        if not session_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired"
            )
        
        # Create new token
        new_token_data = {
            "sub": user_id,
            "username": username,
            "role": role,
            "tenant_id": tenant_id,
            "exp": datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        }
        
        new_access_token = jwt.encode(new_token_data, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        
        # Extend session
        await redis_client.extend_session(user_id, settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)
        
        return TokenResponse(
            access_token=new_access_token,
            token_type="bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )
        
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """Dependency to get current authenticated user"""
    try:
        # Decode JWT token
        payload = jwt.decode(
            credentials.credentials,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token"
            )
        
        # Check session in Redis
        session_data = await redis_client.get_session(user_id)
        if not session_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired"
            )
        
        return session_data
        
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )


def authenticate_user(username: str, password: str) -> dict:
    """Authenticate user credentials (placeholder)"""
    # TODO: Implement actual database authentication
    return {"user_id": "test", "username": username}


def create_access_token(data: dict) -> str:
    """Create JWT access token"""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)