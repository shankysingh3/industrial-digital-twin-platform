from sqlalchemy import Column, String, Text, DateTime, JSON, ForeignKey, Integer
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from core.database import Base
from datetime import datetime

class Asset(Base):
    __tablename__ = "assets"
    
    asset_id = Column(String(50), primary_key=True)
    asset_name = Column(String(255), nullable=False)
    description = Column(Text)
    asset_type = Column(String(100), nullable=False)
    manufacturer = Column(String(255))
    model = Column(String(255))
    serial_number = Column(String(255))
    location = Column(String(500))
    plant_id = Column(String(50), nullable=False)
    area_id = Column(String(50))
    unit_id = Column(String(50))
    status = Column(String(50), default="Active")
    installation_date = Column(DateTime)
    commissioned_date = Column(DateTime)
    decommissioned_date = Column(DateTime)
    criticality_level = Column(String(50))
    specifications = Column(JSON)
    operating_parameters = Column(JSON)
    maintenance_schedule = Column(JSON)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    created_by = Column(String(50))
    updated_by = Column(String(50))

class AssetHierarchy(Base):
    __tablename__ = "asset_hierarchy"
    
    hierarchy_id = Column(Integer, primary_key=True, autoincrement=True)
    parent_asset_id = Column(String(50), ForeignKey("assets.asset_id"), nullable=False)
    child_asset_id = Column(String(50), ForeignKey("assets.asset_id"), nullable=False)
    relationship_type = Column(String(50), default="contains")
    level = Column(Integer)
    path = Column(String(1000))
    created_at = Column(DateTime, default=func.now())
    
    # Relationships
    parent_asset = relationship("Asset", foreign_keys=[parent_asset_id])
    child_asset = relationship("Asset", foreign_keys=[child_asset_id])