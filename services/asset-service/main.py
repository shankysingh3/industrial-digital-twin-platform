from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy import select, and_, or_
from typing import List, Optional, Dict, Any
import uvicorn
from datetime import datetime
from pydantic import BaseModel

from core.database import get_db
from models.asset import Asset, AssetHierarchy
from schemas.asset import AssetCreate, AssetUpdate, AssetResponse, AssetHierarchyResponse
from core.config import settings

app = FastAPI(
    title="Digital Twin Asset Service",
    description="Microservice for managing assets and hierarchy in the Digital Twin Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "asset-service", "timestamp": datetime.utcnow()}

@app.get("/assets", response_model=List[AssetResponse])
async def get_assets(
    plant_id: Optional[str] = Query(None),
    asset_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db)
):
    """Get all assets with optional filtering"""
    query = select(Asset)
    
    # Apply filters
    conditions = []
    if plant_id:
        conditions.append(Asset.plant_id == plant_id)
    if asset_type:
        conditions.append(Asset.asset_type == asset_type)
    if status:
        conditions.append(Asset.status == status)
    
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    assets = result.scalars().all()
    
    return assets

@app.get("/assets/{asset_id}", response_model=AssetResponse)
async def get_asset(asset_id: str, db: AsyncSession = Depends(get_db)):
    """Get a specific asset by ID"""
    query = select(Asset).where(Asset.asset_id == asset_id)
    result = await db.execute(query)
    asset = result.scalar_one_or_none()
    
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    return asset

@app.post("/assets", response_model=AssetResponse)
async def create_asset(asset_data: AssetCreate, db: AsyncSession = Depends(get_db)):
    """Create a new asset"""
    # Check if asset_id already exists
    existing_query = select(Asset).where(Asset.asset_id == asset_data.asset_id)
    existing_result = await db.execute(existing_query)
    if existing_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Asset ID already exists")
    
    asset = Asset(**asset_data.dict())
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    
    return asset

@app.put("/assets/{asset_id}", response_model=AssetResponse)
async def update_asset(
    asset_id: str, 
    asset_data: AssetUpdate, 
    db: AsyncSession = Depends(get_db)
):
    """Update an existing asset"""
    query = select(Asset).where(Asset.asset_id == asset_id)
    result = await db.execute(query)
    asset = result.scalar_one_or_none()
    
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    # Update fields
    update_data = asset_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(asset, field, value)
    
    asset.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(asset)
    
    return asset

@app.delete("/assets/{asset_id}")
async def delete_asset(asset_id: str, db: AsyncSession = Depends(get_db)):
    """Delete an asset"""
    query = select(Asset).where(Asset.asset_id == asset_id)
    result = await db.execute(query)
    asset = result.scalar_one_or_none()
    
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    await db.delete(asset)
    await db.commit()
    
    return {"message": "Asset deleted successfully"}

@app.get("/assets/{asset_id}/hierarchy", response_model=List[AssetHierarchyResponse])
async def get_asset_hierarchy(asset_id: str, db: AsyncSession = Depends(get_db)):
    """Get the hierarchy relationships for an asset"""
    query = select(AssetHierarchy).where(
        or_(
            AssetHierarchy.parent_asset_id == asset_id,
            AssetHierarchy.child_asset_id == asset_id
        )
    )
    result = await db.execute(query)
    hierarchy = result.scalars().all()
    
    return hierarchy

@app.post("/assets/hierarchy")
async def create_hierarchy_relationship(
    parent_id: str,
    child_id: str,
    relationship_type: str = "contains",
    db: AsyncSession = Depends(get_db)
):
    """Create a parent-child relationship between assets"""
    # Verify both assets exist
    parent_query = select(Asset).where(Asset.asset_id == parent_id)
    child_query = select(Asset).where(Asset.asset_id == child_id)
    
    parent_result = await db.execute(parent_query)
    child_result = await db.execute(child_query)
    
    if not parent_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Parent asset not found")
    if not child_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Child asset not found")
    
    # Check if relationship already exists
    existing_query = select(AssetHierarchy).where(
        and_(
            AssetHierarchy.parent_asset_id == parent_id,
            AssetHierarchy.child_asset_id == child_id
        )
    )
    existing_result = await db.execute(existing_query)
    if existing_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Hierarchy relationship already exists")
    
    hierarchy = AssetHierarchy(
        parent_asset_id=parent_id,
        child_asset_id=child_id,
        relationship_type=relationship_type
    )
    
    db.add(hierarchy)
    await db.commit()
    await db.refresh(hierarchy)
    
    return {"message": "Hierarchy relationship created successfully", "hierarchy": hierarchy}

@app.get("/assets/tree/{root_asset_id}")
async def get_asset_tree(root_asset_id: str, db: AsyncSession = Depends(get_db)):
    """Get the complete asset tree starting from a root asset"""
    
    async def build_tree(asset_id: str, visited: set = None) -> Dict[str, Any]:
        if visited is None:
            visited = set()
        
        if asset_id in visited:
            return None  # Prevent circular references
        
        visited.add(asset_id)
        
        # Get asset info
        asset_query = select(Asset).where(Asset.asset_id == asset_id)
        asset_result = await db.execute(asset_query)
        asset = asset_result.scalar_one_or_none()
        
        if not asset:
            return None
        
        # Get children
        children_query = select(AssetHierarchy).where(AssetHierarchy.parent_asset_id == asset_id)
        children_result = await db.execute(children_query)
        children_relationships = children_result.scalars().all()
        
        children = []
        for relationship in children_relationships:
            child_tree = await build_tree(relationship.child_asset_id, visited.copy())
            if child_tree:
                children.append(child_tree)
        
        return {
            "asset_id": asset.asset_id,
            "asset_name": asset.asset_name,
            "asset_type": asset.asset_type,
            "status": asset.status,
            "location": asset.location,
            "children": children
        }
    
    tree = await build_tree(root_asset_id)
    if not tree:
        raise HTTPException(status_code=404, detail="Root asset not found")
    
    return tree

@app.get("/assets/search")
async def search_assets(
    q: str = Query(..., description="Search query"),
    db: AsyncSession = Depends(get_db)
):
    """Search assets by name, description, or other fields"""
    query = select(Asset).where(
        or_(
            Asset.asset_name.ilike(f"%{q}%"),
            Asset.description.ilike(f"%{q}%"),
            Asset.location.ilike(f"%{q}%"),
            Asset.asset_type.ilike(f"%{q}%")
        )
    )
    
    result = await db.execute(query)
    assets = result.scalars().all()
    
    return assets

@app.get("/stats/summary")
async def get_asset_summary(db: AsyncSession = Depends(get_db)):
    """Get summary statistics about assets"""
    from sqlalchemy import func
    
    # Total assets
    total_query = select(func.count(Asset.asset_id))
    total_result = await db.execute(total_query)
    total_assets = total_result.scalar()
    
    # Assets by status
    status_query = select(Asset.status, func.count(Asset.asset_id)).group_by(Asset.status)
    status_result = await db.execute(status_query)
    status_counts = dict(status_result.all())
    
    # Assets by type
    type_query = select(Asset.asset_type, func.count(Asset.asset_id)).group_by(Asset.asset_type)
    type_result = await db.execute(type_query)
    type_counts = dict(type_result.all())
    
    return {
        "total_assets": total_assets,
        "by_status": status_counts,
        "by_type": type_counts,
        "active_assets": status_counts.get("Active", 0),
        "maintenance_assets": status_counts.get("Maintenance", 0),
        "offline_assets": status_counts.get("Offline", 0)
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)