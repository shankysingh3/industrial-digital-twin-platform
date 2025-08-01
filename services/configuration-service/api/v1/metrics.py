from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from core.database import get_db
from models.configuration import MetricDefinition as MetricDefinitionModel
from schemas.configuration import (
    MetricDefinition,
    MetricDefinitionCreate,
    MetricDefinitionUpdate,
    MetricDefinitionList,
    ConfigurationResponse
)

router = APIRouter()

@router.get("/metrics", response_model=MetricDefinitionList)
async def get_metric_definitions(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Number of records to return"),
    industry_type: Optional[str] = Query(None, description="Filter by industry type"),
    use_case: Optional[str] = Query(None, description="Filter by use case"),
    category: Optional[str] = Query(None, description="Filter by metric category"),
    active_only: bool = Query(True, description="Only return active metrics"),
    db: Session = Depends(get_db)
):
    """Get metric definitions with optional filtering"""
    try:
        query = db.query(MetricDefinitionModel)
        
        if active_only:
            query = query.filter(MetricDefinitionModel.is_active == True)
        if industry_type:
            query = query.filter(MetricDefinitionModel.industry_type == industry_type)
        if use_case:
            query = query.filter(MetricDefinitionModel.use_case == use_case)
        if category:
            query = query.filter(MetricDefinitionModel.metric_category == category)
        
        query = query.order_by(MetricDefinitionModel.metric_category, MetricDefinitionModel.metric_name)
        
        total = query.count()
        items = query.offset(skip).limit(limit).all()
        
        return MetricDefinitionList(
            items=items,
            total=total,
            page=(skip // limit) + 1,
            per_page=limit
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve metric definitions: {str(e)}")

@router.get("/metrics/{metric_id}", response_model=MetricDefinition)
async def get_metric_definition(
    metric_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific metric definition by ID"""
    metric = db.query(MetricDefinitionModel).filter(
        MetricDefinitionModel.metric_id == metric_id
    ).first()
    
    if not metric:
        raise HTTPException(status_code=404, detail="Metric definition not found")
    
    return metric

@router.get("/metrics/code/{metric_code}", response_model=MetricDefinition)
async def get_metric_definition_by_code(
    metric_code: str,
    db: Session = Depends(get_db)
):
    """Get a specific metric definition by code"""
    metric = db.query(MetricDefinitionModel).filter(
        MetricDefinitionModel.metric_code == metric_code
    ).first()
    
    if not metric:
        raise HTTPException(status_code=404, detail="Metric definition not found")
    
    return metric

@router.post("/metrics", response_model=MetricDefinition)
async def create_metric_definition(
    metric_data: MetricDefinitionCreate,
    db: Session = Depends(get_db)
):
    """Create a new metric definition"""
    try:
        # Check if metric code already exists
        existing = db.query(MetricDefinitionModel).filter(
            MetricDefinitionModel.metric_code == metric_data.metric_code
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=409, 
                detail=f"Metric code {metric_data.metric_code} already exists"
            )
        
        db_metric = MetricDefinitionModel(**metric_data.model_dump())
        db.add(db_metric)
        db.commit()
        db.refresh(db_metric)
        
        return db_metric
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create metric definition: {str(e)}")

@router.put("/metrics/{metric_id}", response_model=MetricDefinition)
async def update_metric_definition(
    metric_id: int,
    metric_data: MetricDefinitionUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing metric definition"""
    try:
        db_metric = db.query(MetricDefinitionModel).filter(
            MetricDefinitionModel.metric_id == metric_id
        ).first()
        
        if not db_metric:
            raise HTTPException(status_code=404, detail="Metric definition not found")
        
        # Check if updating metric code conflicts with existing
        if metric_data.metric_code and metric_data.metric_code != db_metric.metric_code:
            existing = db.query(MetricDefinitionModel).filter(
                MetricDefinitionModel.metric_code == metric_data.metric_code,
                MetricDefinitionModel.metric_id != metric_id
            ).first()
            
            if existing:
                raise HTTPException(
                    status_code=409, 
                    detail=f"Metric code {metric_data.metric_code} already exists"
                )
        
        # Update only provided fields
        update_data = metric_data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_metric, field, value)
        
        db.commit()
        db.refresh(db_metric)
        
        return db_metric
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update metric definition: {str(e)}")

@router.delete("/metrics/{metric_id}", response_model=ConfigurationResponse)
async def delete_metric_definition(
    metric_id: int,
    db: Session = Depends(get_db)
):
    """Delete a metric definition"""
    try:
        db_metric = db.query(MetricDefinitionModel).filter(
            MetricDefinitionModel.metric_id == metric_id
        ).first()
        
        if not db_metric:
            raise HTTPException(status_code=404, detail="Metric definition not found")
        
        db.delete(db_metric)
        db.commit()
        
        return ConfigurationResponse(
            success=True,
            message=f"Metric definition {metric_id} deleted successfully"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete metric definition: {str(e)}")

@router.post("/metrics/bulk", response_model=ConfigurationResponse)
async def bulk_create_metric_definitions(
    metrics: List[MetricDefinitionCreate],
    db: Session = Depends(get_db)
):
    """Bulk create metric definitions"""
    try:
        created_count = 0
        skipped_count = 0
        
        for metric_data in metrics:
            # Check if metric code already exists
            existing = db.query(MetricDefinitionModel).filter(
                MetricDefinitionModel.metric_code == metric_data.metric_code
            ).first()
            
            if not existing:
                db_metric = MetricDefinitionModel(**metric_data.model_dump())
                db.add(db_metric)
                created_count += 1
            else:
                skipped_count += 1
        
        db.commit()
        
        return ConfigurationResponse(
            success=True,
            message=f"Successfully created {created_count} metric definitions, skipped {skipped_count} duplicates",
            data={
                "created_count": created_count,
                "skipped_count": skipped_count,
                "total_submitted": len(metrics)
            }
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to bulk create metric definitions: {str(e)}")

@router.get("/metrics/categories", response_model=List[str])
async def get_metric_categories(
    db: Session = Depends(get_db)
):
    """Get all unique metric categories"""
    try:
        categories = db.query(MetricDefinitionModel.metric_category).distinct().all()
        return [category[0] for category in categories if category[0]]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve metric categories: {str(e)}")

@router.get("/metrics/industry-types", response_model=List[str])
async def get_industry_types(
    db: Session = Depends(get_db)
):
    """Get all unique industry types"""
    try:
        industry_types = db.query(MetricDefinitionModel.industry_type).distinct().all()
        return [industry_type[0] for industry_type in industry_types if industry_type[0]]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve industry types: {str(e)}")

@router.get("/metrics/use-cases", response_model=List[str])
async def get_use_cases(
    db: Session = Depends(get_db)
):
    """Get all unique use cases"""
    try:
        use_cases = db.query(MetricDefinitionModel.use_case).distinct().all()
        return [use_case[0] for use_case in use_cases if use_case[0]]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve use cases: {str(e)}")