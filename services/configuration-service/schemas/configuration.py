from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from decimal import Decimal

# Hierarchy Definition Schemas
class HierarchyDefinitionBase(BaseModel):
    tenant_id: str = "default"
    level_number: int = Field(..., ge=1, le=10)
    level_name: str = Field(..., max_length=64)
    level_code: str = Field(..., max_length=16)
    level_description: Optional[str] = Field(None, max_length=256)
    is_required: bool = True
    parent_level: Optional[int] = None
    icon_name: Optional[str] = Field(None, max_length=32)
    validation_rules: Optional[Dict[str, Any]] = None

class HierarchyDefinitionCreate(HierarchyDefinitionBase):
    pass

class HierarchyDefinitionUpdate(BaseModel):
    level_name: Optional[str] = Field(None, max_length=64)
    level_code: Optional[str] = Field(None, max_length=16)
    level_description: Optional[str] = Field(None, max_length=256)
    is_required: Optional[bool] = None
    parent_level: Optional[int] = None
    icon_name: Optional[str] = Field(None, max_length=32)
    validation_rules: Optional[Dict[str, Any]] = None

class HierarchyDefinition(HierarchyDefinitionBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Metric Definition Schemas
class MetricDefinitionBase(BaseModel):
    metric_code: str = Field(..., max_length=64)
    metric_name: str = Field(..., max_length=128)
    metric_description: Optional[str] = None
    metric_category: str = Field(..., max_length=64)
    unit: str = Field(..., max_length=32)
    data_type: str = "numeric"
    industry_type: Optional[str] = Field(None, max_length=64)
    use_case: Optional[str] = Field(None, max_length=128)
    calculation_method: Optional[str] = None
    aggregation_method: str = "average"
    normal_range_min: Optional[Decimal] = None
    normal_range_max: Optional[Decimal] = None
    threshold_warning_min: Optional[Decimal] = None
    threshold_warning_max: Optional[Decimal] = None
    threshold_critical_min: Optional[Decimal] = None
    threshold_critical_max: Optional[Decimal] = None
    is_active: bool = True
    tags: Optional[Dict[str, Any]] = None
    metadata: Optional[Dict[str, Any]] = None

class MetricDefinitionCreate(MetricDefinitionBase):
    pass

class MetricDefinitionUpdate(BaseModel):
    metric_code: Optional[str] = Field(None, max_length=64)
    metric_name: Optional[str] = Field(None, max_length=128)
    metric_description: Optional[str] = None
    metric_category: Optional[str] = Field(None, max_length=64)
    unit: Optional[str] = Field(None, max_length=32)
    data_type: Optional[str] = None
    industry_type: Optional[str] = Field(None, max_length=64)
    use_case: Optional[str] = Field(None, max_length=128)
    calculation_method: Optional[str] = None
    aggregation_method: Optional[str] = None
    normal_range_min: Optional[Decimal] = None
    normal_range_max: Optional[Decimal] = None
    threshold_warning_min: Optional[Decimal] = None
    threshold_warning_max: Optional[Decimal] = None
    threshold_critical_min: Optional[Decimal] = None
    threshold_critical_max: Optional[Decimal] = None
    is_active: Optional[bool] = None
    tags: Optional[Dict[str, Any]] = None
    metadata: Optional[Dict[str, Any]] = None

class MetricDefinition(MetricDefinitionBase):
    metric_id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Rule Template Schemas
class RuleTemplateBase(BaseModel):
    template_name: str = Field(..., max_length=128)
    template_code: str = Field(..., max_length=64)
    template_category: str = Field(..., max_length=64)
    template_description: Optional[str] = None
    industry_type: Optional[str] = Field(None, max_length=64)
    use_case: Optional[str] = Field(None, max_length=128)
    rule_type: str = Field(..., max_length=32)
    condition_logic: Dict[str, Any] = Field(...)
    action_logic: Dict[str, Any] = Field(...)
    severity_level: str = "medium"
    priority: int = Field(5, ge=1, le=10)
    escalation_rules: Optional[Dict[str, Any]] = None
    notification_template: Optional[Dict[str, Any]] = None
    documentation: Optional[str] = None
    tags: Optional[Dict[str, Any]] = None
    is_active: bool = True

class RuleTemplateCreate(RuleTemplateBase):
    pass

class RuleTemplateUpdate(BaseModel):
    template_name: Optional[str] = Field(None, max_length=128)
    template_code: Optional[str] = Field(None, max_length=64)
    template_category: Optional[str] = Field(None, max_length=64)
    template_description: Optional[str] = None
    industry_type: Optional[str] = Field(None, max_length=64)
    use_case: Optional[str] = Field(None, max_length=128)
    rule_type: Optional[str] = Field(None, max_length=32)
    condition_logic: Optional[Dict[str, Any]] = None
    action_logic: Optional[Dict[str, Any]] = None
    severity_level: Optional[str] = None
    priority: Optional[int] = Field(None, ge=1, le=10)
    escalation_rules: Optional[Dict[str, Any]] = None
    notification_template: Optional[Dict[str, Any]] = None
    documentation: Optional[str] = None
    tags: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None

class RuleTemplate(RuleTemplateBase):
    template_id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Configured Rule Schemas
class ConfiguredRuleBase(BaseModel):
    tenant_id: str = "default"
    template_id: int
    rule_name: str = Field(..., max_length=128)
    asset_id: Optional[str] = Field(None, max_length=50)
    metric_code: Optional[str] = Field(None, max_length=64)
    condition_parameters: Dict[str, Any] = Field(...)
    action_parameters: Dict[str, Any] = Field(...)
    is_active: bool = True
    created_by: Optional[str] = Field(None, max_length=50)

class ConfiguredRuleCreate(ConfiguredRuleBase):
    pass

class ConfiguredRuleUpdate(BaseModel):
    rule_name: Optional[str] = Field(None, max_length=128)
    asset_id: Optional[str] = Field(None, max_length=50)
    metric_code: Optional[str] = Field(None, max_length=64)
    condition_parameters: Optional[Dict[str, Any]] = None
    action_parameters: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None

class ConfiguredRule(ConfiguredRuleBase):
    rule_id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Tenant Configuration Schemas
class TenantConfigurationBase(BaseModel):
    tenant_id: str = Field(..., max_length=50)
    tenant_name: str = Field(..., max_length=128)
    industry_type: str = Field(..., max_length=64)
    configuration_template: Optional[str] = Field(None, max_length=64)
    custom_settings: Optional[Dict[str, Any]] = None
    branding: Optional[Dict[str, Any]] = None
    feature_flags: Optional[Dict[str, Any]] = None
    data_retention_days: int = 365
    max_assets: int = 10000
    max_users: int = 100
    is_active: bool = True

class TenantConfigurationCreate(TenantConfigurationBase):
    pass

class TenantConfigurationUpdate(BaseModel):
    tenant_name: Optional[str] = Field(None, max_length=128)
    industry_type: Optional[str] = Field(None, max_length=64)
    configuration_template: Optional[str] = Field(None, max_length=64)
    custom_settings: Optional[Dict[str, Any]] = None
    branding: Optional[Dict[str, Any]] = None
    feature_flags: Optional[Dict[str, Any]] = None
    data_retention_days: Optional[int] = None
    max_assets: Optional[int] = None
    max_users: Optional[int] = None
    is_active: Optional[bool] = None

class TenantConfiguration(TenantConfigurationBase):
    config_id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Response Models
class ConfigurationResponse(BaseModel):
    success: bool
    message: str
    data: Optional[Dict[str, Any]] = None

class HierarchyDefinitionList(BaseModel):
    items: List[HierarchyDefinition]
    total: int
    page: int = 1
    per_page: int = 100

class MetricDefinitionList(BaseModel):
    items: List[MetricDefinition]
    total: int
    page: int = 1
    per_page: int = 100

class RuleTemplateList(BaseModel):
    items: List[RuleTemplate]
    total: int
    page: int = 1
    per_page: int = 100