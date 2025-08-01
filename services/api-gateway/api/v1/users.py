"""
Digital Twin Platform - User Management Endpoints
User CRUD operations and management
"""

from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

from api.v1.auth import get_current_user

router = APIRouter()


class User(BaseModel):
    user_id: str
    username: str
    email: str
    full_name: str
    role: str
    department: Optional[str] = None
    active: bool = True
    created_at: datetime
    last_login: Optional[datetime] = None


class CreateUserRequest(BaseModel):
    username: str
    email: str
    full_name: str
    password: str
    role: str
    department: Optional[str] = None


@router.get("/", response_model=List[User])
async def get_users(current_user: dict = Depends(get_current_user)):
    """Get all users (admin only)"""
    
    if current_user.get("role") != "System_Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # TODO: Implement actual database query
    # Mock data for now
    mock_users = [
        User(
            user_id="admin001",
            username="admin", 
            email="admin@digitaltwin.com",
            full_name="System Administrator",
            role="System_Admin",
            department="IT",
            active=True,
            created_at=datetime.utcnow(),
            last_login=datetime.utcnow()
        ),
        User(
            user_id="plant001",
            username="plant_manager",
            email="plant@digitaltwin.com", 
            full_name="Plant Manager",
            role="Plant_Manager",
            department="Operations",
            active=True,
            created_at=datetime.utcnow(),
            last_login=datetime.utcnow()
        )
    ]
    
    return mock_users


@router.get("/{user_id}", response_model=User)
async def get_user(user_id: str, current_user: dict = Depends(get_current_user)):
    """Get specific user by ID"""
    
    # Users can view their own profile, admins can view any
    if current_user.get("user_id") != user_id and current_user.get("role") != "System_Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # TODO: Implement actual database query
    if user_id == "admin001":
        return User(
            user_id="admin001",
            username="admin",
            email="admin@digitaltwin.com",
            full_name="System Administrator", 
            role="System_Admin",
            department="IT",
            active=True,
            created_at=datetime.utcnow(),
            last_login=datetime.utcnow()
        )
    
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="User not found"
    )


@router.post("/", response_model=User)
async def create_user(
    user_data: CreateUserRequest,
    current_user: dict = Depends(get_current_user)
):
    """Create new user (admin only)"""
    
    if current_user.get("role") != "System_Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # TODO: Implement actual user creation with password hashing
    new_user = User(
        user_id=f"user_{user_data.username}",
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role,
        department=user_data.department,
        active=True,
        created_at=datetime.utcnow()
    )
    
    return new_user


@router.put("/{user_id}", response_model=User)
async def update_user(
    user_id: str,
    user_data: CreateUserRequest,
    current_user: dict = Depends(get_current_user)
):
    """Update user (admin only)"""
    
    if current_user.get("role") != "System_Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # TODO: Implement actual user update
    updated_user = User(
        user_id=user_id,
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role,
        department=user_data.department,
        active=True,
        created_at=datetime.utcnow()  # In real implementation, keep original
    )
    
    return updated_user


@router.delete("/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(get_current_user)):
    """Delete user (admin only)"""
    
    if current_user.get("role") != "System_Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # TODO: Implement actual user deletion (soft delete)
    return {"message": f"User {user_id} deleted successfully"}