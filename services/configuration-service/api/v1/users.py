from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_
from typing import List, Optional
import bcrypt
import csv
import io
import uuid
from datetime import datetime, timedelta

from core.database import get_db
from models.user import User as UserModel
from schemas.user import (
    User,
    UserCreate,
    UserUpdate,
    UserSummary,
    UserList,
    PasswordChange,
    PasswordReset,
    UserResponse,
    UserStats,
    UserBulkCreate,
    UserImportResult
)

router = APIRouter()

def hash_password(password: str) -> str:
    """Hash a password using bcrypt"""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    """Verify a password against its hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def generate_user_id() -> str:
    """Generate a unique user ID"""
    return f"user_{uuid.uuid4().hex[:8]}"

@router.get("/users", response_model=UserList)
async def get_users(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Number of records to return"),
    tenant_id: str = Query("default", description="Tenant ID"),
    role: Optional[str] = Query(None, description="Filter by role"),
    department: Optional[str] = Query(None, description="Filter by department"),
    active_only: bool = Query(True, description="Only return active users"),
    search: Optional[str] = Query(None, description="Search in username, email, or full name"),
    db: Session = Depends(get_db)
):
    """Get users with optional filtering"""
    try:
        query = db.query(UserModel).filter(UserModel.tenant_id == tenant_id)
        
        if active_only:
            query = query.filter(UserModel.active == True)
        if role:
            query = query.filter(UserModel.role == role)
        if department:
            query = query.filter(UserModel.department == department)
        if search:
            search_filter = or_(
                UserModel.username.ilike(f"%{search}%"),
                UserModel.email.ilike(f"%{search}%"),
                UserModel.full_name.ilike(f"%{search}%")
            )
            query = query.filter(search_filter)
        
        query = query.order_by(UserModel.created_at.desc())
        
        total = query.count()
        items = query.offset(skip).limit(limit).all()
        
        return UserList(
            items=[UserSummary.from_orm(item) for item in items],
            total=total,
            page=(skip // limit) + 1,
            per_page=limit
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve users: {str(e)}")

@router.get("/users/{user_id}", response_model=User)
async def get_user(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Get a specific user by ID"""
    user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User.from_orm(user)

@router.post("/users", response_model=User)
async def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    """Create a new user"""
    try:
        # Check if username already exists
        existing_username = db.query(UserModel).filter(
            UserModel.username == user_data.username
        ).first()
        
        if existing_username:
            raise HTTPException(
                status_code=409, 
                detail=f"Username {user_data.username} already exists"
            )
        
        # Check if email already exists
        existing_email = db.query(UserModel).filter(
            UserModel.email == user_data.email
        ).first()
        
        if existing_email:
            raise HTTPException(
                status_code=409, 
                detail=f"Email {user_data.email} already exists"
            )
        
        # Create user with hashed password
        user_dict = user_data.dict(exclude={'password'})
        user_dict['user_id'] = generate_user_id()
        user_dict['password_hash'] = hash_password(user_data.password)
        
        db_user = UserModel(**user_dict)
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        
        return User.from_orm(db_user)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create user: {str(e)}")

@router.put("/users/{user_id}", response_model=User)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing user"""
    try:
        db_user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
        
        if not db_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Check if updating username conflicts with existing
        if user_data.username and user_data.username != db_user.username:
            existing = db.query(UserModel).filter(
                UserModel.username == user_data.username,
                UserModel.user_id != user_id
            ).first()
            
            if existing:
                raise HTTPException(
                    status_code=409, 
                    detail=f"Username {user_data.username} already exists"
                )
        
        # Check if updating email conflicts with existing
        if user_data.email and user_data.email != db_user.email:
            existing = db.query(UserModel).filter(
                UserModel.email == user_data.email,
                UserModel.user_id != user_id
            ).first()
            
            if existing:
                raise HTTPException(
                    status_code=409, 
                    detail=f"Email {user_data.email} already exists"
                )
        
        # Update only provided fields
        update_data = user_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_user, field, value)
        
        db.commit()
        db.refresh(db_user)
        
        return User.from_orm(db_user)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update user: {str(e)}")

@router.delete("/users/{user_id}", response_model=UserResponse)
async def delete_user(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Delete a user (soft delete by deactivating)"""
    try:
        db_user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
        
        if not db_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Soft delete by deactivating
        db_user.active = False
        db.commit()
        
        return UserResponse(
            success=True,
            message=f"User {user_id} deactivated successfully"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete user: {str(e)}")

@router.post("/users/{user_id}/activate", response_model=UserResponse)
async def activate_user(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Activate a deactivated user"""
    try:
        db_user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
        
        if not db_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        db_user.active = True
        db_user.failed_login_attempts = 0
        db_user.locked_until = None
        db.commit()
        
        return UserResponse(
            success=True,
            message=f"User {user_id} activated successfully"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to activate user: {str(e)}")

@router.post("/users/{user_id}/unlock", response_model=UserResponse)
async def unlock_user(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Unlock a locked user account"""
    try:
        db_user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
        
        if not db_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        db_user.failed_login_attempts = 0
        db_user.locked_until = None
        db.commit()
        
        return UserResponse(
            success=True,
            message=f"User {user_id} unlocked successfully"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to unlock user: {str(e)}")

@router.post("/users/{user_id}/reset-password", response_model=UserResponse)
async def reset_user_password(
    user_id: str,
    password_data: PasswordReset,
    db: Session = Depends(get_db)
):
    """Reset a user's password (admin function)"""
    try:
        db_user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
        
        if not db_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        db_user.password_hash = hash_password(password_data.new_password)
        db_user.must_change_password = password_data.must_change_password
        db_user.password_changed_at = datetime.utcnow()
        db_user.failed_login_attempts = 0
        db_user.locked_until = None
        db.commit()
        
        return UserResponse(
            success=True,
            message=f"Password reset successfully for user {user_id}"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to reset password: {str(e)}")

@router.get("/users/stats/summary", response_model=UserStats)
async def get_user_stats(
    tenant_id: str = Query("default", description="Tenant ID"),
    db: Session = Depends(get_db)
):
    """Get user statistics"""
    try:
        base_query = db.query(UserModel).filter(UserModel.tenant_id == tenant_id)
        
        total_users = base_query.count()
        active_users = base_query.filter(UserModel.active == True).count()
        inactive_users = total_users - active_users
        
        # Count locked users (those with locked_until in the future)
        locked_users = base_query.filter(
            and_(
                UserModel.locked_until.isnot(None),
                UserModel.locked_until > datetime.utcnow()
            )
        ).count()
        
        # Users by role
        role_counts = {}
        role_results = db.query(
            UserModel.role, 
            func.count(UserModel.user_id)
        ).filter(UserModel.tenant_id == tenant_id).group_by(UserModel.role).all()
        
        for role, count in role_results:
            role_counts[role] = count
        
        # Users by department
        dept_counts = {}
        dept_results = db.query(
            UserModel.department, 
            func.count(UserModel.user_id)
        ).filter(
            UserModel.tenant_id == tenant_id,
            UserModel.department.isnot(None)
        ).group_by(UserModel.department).all()
        
        for dept, count in dept_results:
            dept_counts[dept or 'Unassigned'] = count
        
        # Recent logins (last 7 days)
        week_ago = datetime.utcnow() - timedelta(days=7)
        recent_logins = base_query.filter(
            UserModel.last_login >= week_ago
        ).count()
        
        return UserStats(
            total_users=total_users,
            active_users=active_users,
            inactive_users=inactive_users,
            locked_users=locked_users,
            users_by_role=role_counts,
            users_by_department=dept_counts,
            recent_logins=recent_logins
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve user stats: {str(e)}")

@router.post("/users/bulk", response_model=UserImportResult)
async def bulk_create_users(
    users_data: UserBulkCreate,
    db: Session = Depends(get_db)
):
    """Bulk create users"""
    try:
        created_count = 0
        skipped_count = 0
        errors = []
        
        for user_data in users_data.users:
            try:
                # Check if user already exists
                existing = db.query(UserModel).filter(
                    or_(
                        UserModel.username == user_data.username,
                        UserModel.email == user_data.email
                    )
                ).first()
                
                if existing:
                    skipped_count += 1
                    errors.append(f"User {user_data.username} already exists")
                    continue
                
                # Create user
                user_dict = user_data.dict(exclude={'password'})
                user_dict['user_id'] = generate_user_id()
                user_dict['password_hash'] = hash_password(user_data.password)
                
                db_user = UserModel(**user_dict)
                db.add(db_user)
                created_count += 1
                
            except Exception as e:
                errors.append(f"Failed to create user {user_data.username}: {str(e)}")
                skipped_count += 1
        
        db.commit()
        
        return UserImportResult(
            success=True,
            message=f"Successfully created {created_count} users, skipped {skipped_count}",
            created_count=created_count,
            skipped_count=skipped_count,
            errors=errors
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to bulk create users: {str(e)}")

@router.post("/users/import", response_model=UserImportResult)
async def import_users_csv(
    file: UploadFile = File(...),
    tenant_id: str = Query("default", description="Tenant ID"),
    db: Session = Depends(get_db)
):
    """Import users from CSV file"""
    try:
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="File must be a CSV")
        
        content = await file.read()
        csv_content = content.decode('utf-8')
        csv_reader = csv.DictReader(io.StringIO(csv_content))
        
        created_count = 0
        skipped_count = 0
        errors = []
        
        for row_num, row in enumerate(csv_reader, start=2):
            try:
                # Validate required fields
                required_fields = ['username', 'email', 'full_name', 'role', 'password']
                missing_fields = [field for field in required_fields if not row.get(field)]
                
                if missing_fields:
                    errors.append(f"Row {row_num}: Missing fields: {', '.join(missing_fields)}")
                    skipped_count += 1
                    continue
                
                # Check if user already exists
                existing = db.query(UserModel).filter(
                    or_(
                        UserModel.username == row['username'].strip(),
                        UserModel.email == row['email'].strip()
                    )
                ).first()
                
                if existing:
                    skipped_count += 1
                    errors.append(f"Row {row_num}: User {row['username']} already exists")
                    continue
                
                # Create user
                user_dict = {
                    'user_id': generate_user_id(),
                    'username': row['username'].strip(),
                    'email': row['email'].strip(),
                    'full_name': row['full_name'].strip(),
                    'role': row['role'].strip(),
                    'department': row.get('department', '').strip() or None,
                    'phone': row.get('phone', '').strip() or None,
                    'active': row.get('active', 'true').lower() == 'true',
                    'tenant_id': tenant_id,
                    'password_hash': hash_password(row['password']),
                    'must_change_password': row.get('must_change_password', 'false').lower() == 'true'
                }
                
                db_user = UserModel(**user_dict)
                db.add(db_user)
                created_count += 1
                
            except Exception as e:
                errors.append(f"Row {row_num}: {str(e)}")
                skipped_count += 1
        
        db.commit()
        
        return UserImportResult(
            success=True,
            message=f"Successfully imported {created_count} users, skipped {skipped_count}",
            created_count=created_count,
            skipped_count=skipped_count,
            errors=errors
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to import users: {str(e)}")

@router.get("/users/roles", response_model=List[str])
async def get_available_roles():
    """Get all available user roles"""
    return [
        'System_Admin',
        'Plant_Manager', 
        'Operations_Supervisor',
        'Maintenance_Technician',
        'Business_Analyst',
        'Compliance_Officer'
    ]

@router.get("/users/departments", response_model=List[str])
async def get_departments(
    tenant_id: str = Query("default", description="Tenant ID"),
    db: Session = Depends(get_db)
):
    """Get all unique departments"""
    try:
        departments = db.query(UserModel.department).filter(
            UserModel.tenant_id == tenant_id,
            UserModel.department.isnot(None)
        ).distinct().all()
        return [dept[0] for dept in departments if dept[0]]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve departments: {str(e)}")