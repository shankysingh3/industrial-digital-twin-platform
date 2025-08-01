from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from core.database import get_db
from models.configuration import RuleTemplate as RuleTemplateModel, ConfiguredRule as ConfiguredRuleModel
from schemas.configuration import (
    RuleTemplate,
    RuleTemplateCreate,
    RuleTemplateUpdate,
    RuleTemplateList,
    ConfiguredRule,
    ConfiguredRuleCreate,
    ConfiguredRuleUpdate,
    ConfigurationResponse
)

router = APIRouter()

# Rule Templates Endpoints
@router.get("/templates", response_model=RuleTemplateList)
async def get_rule_templates(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Number of records to return"),
    industry_type: Optional[str] = Query(None, description="Filter by industry type"),
    use_case: Optional[str] = Query(None, description="Filter by use case"),
    category: Optional[str] = Query(None, description="Filter by template category"),
    rule_type: Optional[str] = Query(None, description="Filter by rule type"),
    active_only: bool = Query(True, description="Only return active templates"),
    db: Session = Depends(get_db)
):
    """Get rule templates with optional filtering"""
    try:
        query = db.query(RuleTemplateModel)
        
        if active_only:
            query = query.filter(RuleTemplateModel.is_active == True)
        if industry_type:
            query = query.filter(RuleTemplateModel.industry_type == industry_type)
        if use_case:
            query = query.filter(RuleTemplateModel.use_case == use_case)
        if category:
            query = query.filter(RuleTemplateModel.template_category == category)
        if rule_type:
            query = query.filter(RuleTemplateModel.rule_type == rule_type)
        
        query = query.order_by(RuleTemplateModel.template_category, RuleTemplateModel.template_name)
        
        total = query.count()
        items = query.offset(skip).limit(limit).all()
        
        return RuleTemplateList(
            items=items,
            total=total,
            page=(skip // limit) + 1,
            per_page=limit
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve rule templates: {str(e)}")

@router.get("/templates/{template_id}", response_model=RuleTemplate)
async def get_rule_template(
    template_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific rule template by ID"""
    template = db.query(RuleTemplateModel).filter(
        RuleTemplateModel.template_id == template_id
    ).first()
    
    if not template:
        raise HTTPException(status_code=404, detail="Rule template not found")
    
    return template

@router.get("/templates/code/{template_code}", response_model=RuleTemplate)
async def get_rule_template_by_code(
    template_code: str,
    db: Session = Depends(get_db)
):
    """Get a specific rule template by code"""
    template = db.query(RuleTemplateModel).filter(
        RuleTemplateModel.template_code == template_code
    ).first()
    
    if not template:
        raise HTTPException(status_code=404, detail="Rule template not found")
    
    return template

@router.post("/templates", response_model=RuleTemplate)
async def create_rule_template(
    template_data: RuleTemplateCreate,
    db: Session = Depends(get_db)
):
    """Create a new rule template"""
    try:
        # Check if template code already exists
        existing = db.query(RuleTemplateModel).filter(
            RuleTemplateModel.template_code == template_data.template_code
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=409, 
                detail=f"Template code {template_data.template_code} already exists"
            )
        
        db_template = RuleTemplateModel(**template_data.model_dump())
        db.add(db_template)
        db.commit()
        db.refresh(db_template)
        
        return db_template
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create rule template: {str(e)}")

@router.put("/templates/{template_id}", response_model=RuleTemplate)
async def update_rule_template(
    template_id: int,
    template_data: RuleTemplateUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing rule template"""
    try:
        db_template = db.query(RuleTemplateModel).filter(
            RuleTemplateModel.template_id == template_id
        ).first()
        
        if not db_template:
            raise HTTPException(status_code=404, detail="Rule template not found")
        
        # Check if updating template code conflicts with existing
        if template_data.template_code and template_data.template_code != db_template.template_code:
            existing = db.query(RuleTemplateModel).filter(
                RuleTemplateModel.template_code == template_data.template_code,
                RuleTemplateModel.template_id != template_id
            ).first()
            
            if existing:
                raise HTTPException(
                    status_code=409, 
                    detail=f"Template code {template_data.template_code} already exists"
                )
        
        # Update only provided fields
        update_data = template_data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_template, field, value)
        
        db.commit()
        db.refresh(db_template)
        
        return db_template
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update rule template: {str(e)}")

@router.delete("/templates/{template_id}", response_model=ConfigurationResponse)
async def delete_rule_template(
    template_id: int,
    db: Session = Depends(get_db)
):
    """Delete a rule template"""
    try:
        db_template = db.query(RuleTemplateModel).filter(
            RuleTemplateModel.template_id == template_id
        ).first()
        
        if not db_template:
            raise HTTPException(status_code=404, detail="Rule template not found")
        
        # Check if template is being used by configured rules
        configured_rules = db.query(ConfiguredRuleModel).filter(
            ConfiguredRuleModel.template_id == template_id
        ).count()
        
        if configured_rules > 0:
            raise HTTPException(
                status_code=409, 
                detail=f"Cannot delete template {template_id}. It is being used by {configured_rules} configured rules."
            )
        
        db.delete(db_template)
        db.commit()
        
        return ConfigurationResponse(
            success=True,
            message=f"Rule template {template_id} deleted successfully"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete rule template: {str(e)}")

# Configured Rules Endpoints
@router.get("/configured", response_model=List[ConfiguredRule])
async def get_configured_rules(
    tenant_id: str = Query("default", description="Tenant ID"),
    template_id: Optional[int] = Query(None, description="Filter by template ID"),
    asset_id: Optional[str] = Query(None, description="Filter by asset ID"),
    active_only: bool = Query(True, description="Only return active rules"),
    db: Session = Depends(get_db)
):
    """Get configured rules for a tenant"""
    try:
        query = db.query(ConfiguredRuleModel).filter(
            ConfiguredRuleModel.tenant_id == tenant_id
        )
        
        if active_only:
            query = query.filter(ConfiguredRuleModel.is_active == True)
        if template_id:
            query = query.filter(ConfiguredRuleModel.template_id == template_id)
        if asset_id:
            query = query.filter(ConfiguredRuleModel.asset_id == asset_id)
        
        rules = query.order_by(ConfiguredRuleModel.rule_name).all()
        return rules
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve configured rules: {str(e)}")

@router.get("/configured/{rule_id}", response_model=ConfiguredRule)
async def get_configured_rule(
    rule_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific configured rule by ID"""
    rule = db.query(ConfiguredRuleModel).filter(
        ConfiguredRuleModel.rule_id == rule_id
    ).first()
    
    if not rule:
        raise HTTPException(status_code=404, detail="Configured rule not found")
    
    return rule

@router.post("/configured", response_model=ConfiguredRule)
async def create_configured_rule(
    rule_data: ConfiguredRuleCreate,
    db: Session = Depends(get_db)
):
    """Create a new configured rule from template"""
    try:
        # Verify template exists
        template = db.query(RuleTemplateModel).filter(
            RuleTemplateModel.template_id == rule_data.template_id,
            RuleTemplateModel.is_active == True
        ).first()
        
        if not template:
            raise HTTPException(status_code=404, detail="Rule template not found or inactive")
        
        db_rule = ConfiguredRuleModel(**rule_data.model_dump())
        db.add(db_rule)
        db.commit()
        db.refresh(db_rule)
        
        return db_rule
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create configured rule: {str(e)}")

@router.put("/configured/{rule_id}", response_model=ConfiguredRule)
async def update_configured_rule(
    rule_id: int,
    rule_data: ConfiguredRuleUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing configured rule"""
    try:
        db_rule = db.query(ConfiguredRuleModel).filter(
            ConfiguredRuleModel.rule_id == rule_id
        ).first()
        
        if not db_rule:
            raise HTTPException(status_code=404, detail="Configured rule not found")
        
        # Update only provided fields
        update_data = rule_data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_rule, field, value)
        
        db.commit()
        db.refresh(db_rule)
        
        return db_rule
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update configured rule: {str(e)}")

@router.delete("/configured/{rule_id}", response_model=ConfigurationResponse)
async def delete_configured_rule(
    rule_id: int,
    db: Session = Depends(get_db)
):
    """Delete a configured rule"""
    try:
        db_rule = db.query(ConfiguredRuleModel).filter(
            ConfiguredRuleModel.rule_id == rule_id
        ).first()
        
        if not db_rule:
            raise HTTPException(status_code=404, detail="Configured rule not found")
        
        db.delete(db_rule)
        db.commit()
        
        return ConfigurationResponse(
            success=True,
            message=f"Configured rule {rule_id} deleted successfully"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete configured rule: {str(e)}")

# Utility Endpoints
@router.get("/templates/categories", response_model=List[str])
async def get_template_categories(
    db: Session = Depends(get_db)
):
    """Get all unique template categories"""
    try:
        categories = db.query(RuleTemplateModel.template_category).distinct().all()
        return [category[0] for category in categories if category[0]]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve template categories: {str(e)}")

@router.get("/templates/rule-types", response_model=List[str])
async def get_rule_types(
    db: Session = Depends(get_db)
):
    """Get all unique rule types"""
    try:
        rule_types = db.query(RuleTemplateModel.rule_type).distinct().all()
        return [rule_type[0] for rule_type in rule_types if rule_type[0]]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve rule types: {str(e)}")