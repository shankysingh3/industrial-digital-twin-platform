from pydantic import BaseModel, Field, EmailStr, validator
from typing import Optional, List
from datetime import datetime
import re

# User Schemas
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=64)
    email: EmailStr
    full_name: str = Field(..., min_length=1, max_length=128)
    role: str = Field(..., max_length=32)
    department: Optional[str] = Field(None, max_length=64)
    phone: Optional[str] = Field(None, max_length=32)
    active: bool = True
    tenant_id: str = Field("default", max_length=50)
    
    @validator('username')
    def validate_username(cls, v):
        if not re.match(r'^[a-zA-Z0-9_.-]+$', v):
            raise ValueError('Username can only contain letters, numbers, dots, hyphens, and underscores')
        return v
    
    @validator('role')
    def validate_role(cls, v):
        valid_roles = [
            'System_Admin', 
            'Plant_Manager', 
            'Operations_Supervisor', 
            'Maintenance_Technician', 
            'Business_Analyst', 
            'Compliance_Officer'
        ]
        if v not in valid_roles:
            raise ValueError(f'Role must be one of: {", ".join(valid_roles)}')
        return v
    
    @validator('phone')
    def validate_phone(cls, v):
        if v and not re.match(r'^[\+]?[1-9][\d]{0,15}$', v.replace(' ', '').replace('-', '').replace('(', '').replace(')', '')):
            raise ValueError('Invalid phone number format')
        return v

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=128)
    must_change_password: bool = False
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        return v

class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=64)
    email: Optional[EmailStr] = None
    full_name: Optional[str] = Field(None, min_length=1, max_length=128)
    role: Optional[str] = Field(None, max_length=32)
    department: Optional[str] = Field(None, max_length=64)
    phone: Optional[str] = Field(None, max_length=32)
    active: Optional[bool] = None
    
    @validator('username')
    def validate_username(cls, v):
        if v and not re.match(r'^[a-zA-Z0-9_.-]+$', v):
            raise ValueError('Username can only contain letters, numbers, dots, hyphens, and underscores')
        return v
    
    @validator('role')
    def validate_role(cls, v):
        if v:
            valid_roles = [
                'System_Admin', 
                'Plant_Manager', 
                'Operations_Supervisor', 
                'Maintenance_Technician', 
                'Business_Analyst', 
                'Compliance_Officer'
            ]
            if v not in valid_roles:
                raise ValueError(f'Role must be one of: {", ".join(valid_roles)}')
        return v

class PasswordChange(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        return v

class PasswordReset(BaseModel):
    new_password: str = Field(..., min_length=8, max_length=128)
    must_change_password: bool = True
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        return v

class User(UserBase):
    user_id: str
    last_login: Optional[datetime] = None
    failed_login_attempts: int = 0
    locked_until: Optional[datetime] = None
    password_changed_at: datetime
    must_change_password: bool = False
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class UserSummary(BaseModel):
    user_id: str
    username: str
    email: str
    full_name: str
    role: str
    department: Optional[str] = None
    active: bool
    last_login: Optional[datetime] = None
    created_at: datetime
    tenant_id: str
    
    class Config:
        from_attributes = True

class UserList(BaseModel):
    items: List[UserSummary]
    total: int
    page: int = 1
    per_page: int = 100

class UserBulkCreate(BaseModel):
    users: List[UserCreate]
    send_welcome_email: bool = False

class UserStats(BaseModel):
    total_users: int
    active_users: int
    inactive_users: int
    locked_users: int
    users_by_role: dict
    users_by_department: dict
    recent_logins: int  # Users who logged in last 7 days

# Response Models
class UserResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None

class UserImportResult(BaseModel):
    success: bool
    message: str
    created_count: int
    skipped_count: int
    errors: List[str] = []