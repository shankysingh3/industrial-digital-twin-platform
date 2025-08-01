from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from core.database import get_db
from models.configuration import HierarchyDefinition as HierarchyDefinitionModel
from schemas.configuration import (
    HierarchyDefinition,
    HierarchyDefinitionCreate,
    HierarchyDefinitionUpdate,
    HierarchyDefinitionList,
    ConfigurationResponse
)

router = APIRouter()

@router.get("/hierarchy", response_model=HierarchyDefinitionList)
async def get_hierarchy_definitions(
    tenant_id: str = Query("default", description="Tenant ID"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Number of records to return"),
    db: Session = Depends(get_db)
):
    """Get hierarchy definitions for a tenant"""
    try:
        query = db.query(HierarchyDefinitionModel).filter(
            HierarchyDefinitionModel.tenant_id == tenant_id
        ).order_by(HierarchyDefinitionModel.level_number)
        
        total = query.count()
        items = query.offset(skip).limit(limit).all()
        
        return HierarchyDefinitionList(
            items=items,
            total=total,
            page=(skip // limit) + 1,
            per_page=limit
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve hierarchy definitions: {str(e)}")

@router.get("/hierarchy/{hierarchy_id}", response_model=HierarchyDefinition)
async def get_hierarchy_definition(
    hierarchy_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific hierarchy definition by ID"""
    hierarchy = db.query(HierarchyDefinitionModel).filter(
        HierarchyDefinitionModel.id == hierarchy_id
    ).first()
    
    if not hierarchy:
        raise HTTPException(status_code=404, detail="Hierarchy definition not found")
    
    return hierarchy

@router.post("/hierarchy", response_model=HierarchyDefinition)
async def create_hierarchy_definition(
    hierarchy_data: HierarchyDefinitionCreate,
    db: Session = Depends(get_db)
):
    """Create a new hierarchy definition"""
    try:
        # Check if level number already exists for tenant
        existing = db.query(HierarchyDefinitionModel).filter(
            HierarchyDefinitionModel.tenant_id == hierarchy_data.tenant_id,
            HierarchyDefinitionModel.level_number == hierarchy_data.level_number
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=409, 
                detail=f"Level number {hierarchy_data.level_number} already exists for tenant {hierarchy_data.tenant_id}"
            )
        
        # Check if level code already exists for tenant
        existing_code = db.query(HierarchyDefinitionModel).filter(
            HierarchyDefinitionModel.tenant_id == hierarchy_data.tenant_id,
            HierarchyDefinitionModel.level_code == hierarchy_data.level_code
        ).first()
        
        if existing_code:
            raise HTTPException(
                status_code=409, 
                detail=f"Level code {hierarchy_data.level_code} already exists for tenant {hierarchy_data.tenant_id}"
            )
        
        db_hierarchy = HierarchyDefinitionModel(**hierarchy_data.model_dump())
        db.add(db_hierarchy)
        db.commit()
        db.refresh(db_hierarchy)
        
        return db_hierarchy
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create hierarchy definition: {str(e)}")

@router.put("/hierarchy/{hierarchy_id}", response_model=HierarchyDefinition)
async def update_hierarchy_definition(
    hierarchy_id: int,
    hierarchy_data: HierarchyDefinitionUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing hierarchy definition"""
    try:
        db_hierarchy = db.query(HierarchyDefinitionModel).filter(
            HierarchyDefinitionModel.id == hierarchy_id
        ).first()
        
        if not db_hierarchy:
            raise HTTPException(status_code=404, detail="Hierarchy definition not found")
        
        # Update only provided fields
        update_data = hierarchy_data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_hierarchy, field, value)
        
        db.commit()
        db.refresh(db_hierarchy)
        
        return db_hierarchy
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update hierarchy definition: {str(e)}")

@router.delete("/hierarchy/{hierarchy_id}", response_model=ConfigurationResponse)
async def delete_hierarchy_definition(
    hierarchy_id: int,
    db: Session = Depends(get_db)
):
    """Delete a hierarchy definition"""
    try:
        db_hierarchy = db.query(HierarchyDefinitionModel).filter(
            HierarchyDefinitionModel.id == hierarchy_id
        ).first()
        
        if not db_hierarchy:
            raise HTTPException(status_code=404, detail="Hierarchy definition not found")
        
        db.delete(db_hierarchy)
        db.commit()
        
        return ConfigurationResponse(
            success=True,
            message=f"Hierarchy definition {hierarchy_id} deleted successfully"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete hierarchy definition: {str(e)}")

@router.post("/hierarchy/bulk", response_model=ConfigurationResponse)
async def bulk_create_hierarchy_definitions(
    hierarchies: List[HierarchyDefinitionCreate],
    db: Session = Depends(get_db)
):
    """Bulk create hierarchy definitions"""
    try:
        created_count = 0
        
        for hierarchy_data in hierarchies:
            # Check if level already exists
            existing = db.query(HierarchyDefinitionModel).filter(
                HierarchyDefinitionModel.tenant_id == hierarchy_data.tenant_id,
                HierarchyDefinitionModel.level_number == hierarchy_data.level_number
            ).first()
            
            if not existing:
                db_hierarchy = HierarchyDefinitionModel(**hierarchy_data.model_dump())
                db.add(db_hierarchy)
                created_count += 1
        
        db.commit()
        
        return ConfigurationResponse(
            success=True,
            message=f"Successfully created {created_count} hierarchy definitions",
            data={"created_count": created_count, "total_submitted": len(hierarchies)}
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to bulk create hierarchy definitions: {str(e)}")

@router.get("/hierarchy/templates/{template_name}", response_model=List[HierarchyDefinition])
async def get_hierarchy_template(
    template_name: str,
    tenant_id: str = Query("default", description="Tenant ID"),
    db: Session = Depends(get_db)
):
    """Get predefined hierarchy templates"""
    templates = {
        "adnoc_8_level": [
            {"level_number": 1, "level_name": "Company", "level_code": "COMP", "level_description": "Corporate entity", "is_required": True},
            {"level_number": 2, "level_name": "Business Unit", "level_code": "BU", "level_description": "Business division", "is_required": True},
            {"level_number": 3, "level_name": "Site/Field", "level_code": "SITE", "level_description": "Physical location", "is_required": True},
            {"level_number": 4, "level_name": "Plant/Facility", "level_code": "PLANT", "level_description": "Processing facility", "is_required": True},
            {"level_number": 5, "level_name": "Area/Zone", "level_code": "AREA", "level_description": "Process area", "is_required": True},
            {"level_number": 6, "level_name": "Process Unit", "level_code": "UNIT", "level_description": "Process unit", "is_required": True},
            {"level_number": 7, "level_name": "Equipment/System", "level_code": "EQUIP", "level_description": "Individual equipment", "is_required": True},
            {"level_number": 8, "level_name": "Sensor/Tag", "level_code": "SENSOR", "level_description": "Measurement point", "is_required": True}
        ],
        "generic_oil_gas": [
            {"level_number": 1, "level_name": "Company", "level_code": "COMP", "level_description": "Oil & Gas company", "is_required": True},
            {"level_number": 2, "level_name": "Region", "level_code": "REGION", "level_description": "Geographic region", "is_required": True},
            {"level_number": 3, "level_name": "Field/Site", "level_code": "FIELD", "level_description": "Oil/gas field", "is_required": True},
            {"level_number": 4, "level_name": "Facility", "level_code": "FACILITY", "level_description": "Processing facility", "is_required": True},
            {"level_number": 5, "level_name": "Equipment", "level_code": "EQUIPMENT", "level_description": "Major equipment", "is_required": True},
            {"level_number": 6, "level_name": "Measurement Point", "level_code": "POINT", "level_description": "Sensor or tag", "is_required": True}
        ],
        "manufacturing": [
            {"level_number": 1, "level_name": "Company", "level_code": "COMP", "level_description": "Manufacturing company", "is_required": True},
            {"level_number": 2, "level_name": "Plant", "level_code": "PLANT", "level_description": "Manufacturing plant", "is_required": True},
            {"level_number": 3, "level_name": "Production Line", "level_code": "LINE", "level_description": "Production line", "is_required": True},
            {"level_number": 4, "level_name": "Equipment", "level_code": "EQUIP", "level_description": "Manufacturing equipment", "is_required": True},
            {"level_number": 5, "level_name": "Sensor", "level_code": "SENSOR", "level_description": "Measurement sensor", "is_required": True}
        ]
    }
    
    if template_name not in templates:
        raise HTTPException(status_code=404, detail=f"Template '{template_name}' not found")
    
    template_data = templates[template_name]
    hierarchy_list = []
    
    for item in template_data:
        hierarchy_list.append(HierarchyDefinition(
            id=0,  # Template items don't have IDs
            tenant_id=tenant_id,
            created_at=None,
            updated_at=None,
            **item
        ))
    
    return hierarchy_list