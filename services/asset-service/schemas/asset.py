from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime

class AssetBase(BaseModel):
    asset_name: str
    description: Optional[str] = None
    asset_type: str
    manufacturer: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    location: Optional[str] = None
    plant_id: str
    area_id: Optional[str] = None
    unit_id: Optional[str] = None
    status: Optional[str] = "Active"
    installation_date: Optional[datetime] = None
    commissioned_date: Optional[datetime] = None
    decommissioned_date: Optional[datetime] = None
    criticality_level: Optional[str] = None
    specifications: Optional[Dict[str, Any]] = None
    operating_parameters: Optional[Dict[str, Any]] = None
    maintenance_schedule: Optional[Dict[str, Any]] = None

class AssetCreate(AssetBase):
    asset_id: str

class AssetUpdate(AssetBase):
    asset_name: Optional[str] = None
    asset_type: Optional[str] = None
    plant_id: Optional[str] = None

class AssetResponse(AssetBase):
    asset_id: str
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None
    updated_by: Optional[str] = None
    
    class Config:
        from_attributes = True

class AssetHierarchyBase(BaseModel):
    parent_asset_id: str
    child_asset_id: str
    relationship_type: str = "contains"
    level: Optional[int] = None
    path: Optional[str] = None

class AssetHierarchyResponse(AssetHierarchyBase):
    hierarchy_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class AssetTreeNode(BaseModel):
    asset_id: str
    asset_name: str
    asset_type: str
    status: str
    location: Optional[str] = None
    children: List['AssetTreeNode'] = []

# Enable forward references
AssetTreeNode.model_rebuild()