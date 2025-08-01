from sqlalchemy import Column, String, Integer, Boolean, DateTime, JSON, Text, DECIMAL
from sqlalchemy.sql import func
from core.database import Base

class HierarchyDefinition(Base):
    __tablename__ = "hierarchy_definitions"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    tenant_id = Column(String(50), nullable=False, default='default')
    level_number = Column(Integer, nullable=False)
    level_name = Column(String(64), nullable=False)
    level_code = Column(String(16), nullable=False)
    level_description = Column(String(256))
    is_required = Column(Boolean, default=True)
    parent_level = Column(Integer)
    icon_name = Column(String(32))
    validation_rules = Column(JSON)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

class MetricDefinition(Base):
    __tablename__ = "metric_definitions"
    
    metric_id = Column(Integer, primary_key=True, autoincrement=True)
    metric_code = Column(String(64), nullable=False, unique=True)
    metric_name = Column(String(128), nullable=False)
    metric_description = Column(Text)
    metric_category = Column(String(64), nullable=False)
    unit = Column(String(32), nullable=False)
    data_type = Column(String(32), default='numeric')
    industry_type = Column(String(64))
    use_case = Column(String(128))
    calculation_method = Column(Text)
    aggregation_method = Column(String(32), default='average')
    normal_range_min = Column(DECIMAL(15, 4))
    normal_range_max = Column(DECIMAL(15, 4))
    threshold_warning_min = Column(DECIMAL(15, 4))
    threshold_warning_max = Column(DECIMAL(15, 4))
    threshold_critical_min = Column(DECIMAL(15, 4))
    threshold_critical_max = Column(DECIMAL(15, 4))
    is_active = Column(Boolean, default=True)
    tags = Column(JSON)
    metadata = Column(JSON)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

class RuleTemplate(Base):
    __tablename__ = "rule_templates"
    
    template_id = Column(Integer, primary_key=True, autoincrement=True)
    template_name = Column(String(128), nullable=False)
    template_code = Column(String(64), nullable=False, unique=True)
    template_category = Column(String(64), nullable=False)
    template_description = Column(Text)
    industry_type = Column(String(64))
    use_case = Column(String(128))
    rule_type = Column(String(32), nullable=False)  # threshold, pattern, anomaly, compliance
    condition_logic = Column(JSON, nullable=False)
    action_logic = Column(JSON, nullable=False)
    severity_level = Column(String(16), default='medium')
    priority = Column(Integer, default=5)
    escalation_rules = Column(JSON)
    notification_template = Column(JSON)
    documentation = Column(Text)
    tags = Column(JSON)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

class ConfiguredRule(Base):
    __tablename__ = "configured_rules"
    
    rule_id = Column(Integer, primary_key=True, autoincrement=True)
    tenant_id = Column(String(50), nullable=False, default='default')
    template_id = Column(Integer, nullable=False)
    rule_name = Column(String(128), nullable=False)
    asset_id = Column(String(50))
    metric_code = Column(String(64))
    condition_parameters = Column(JSON, nullable=False)
    action_parameters = Column(JSON, nullable=False)
    is_active = Column(Boolean, default=True)
    created_by = Column(String(50))
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

class TenantConfiguration(Base):
    __tablename__ = "tenant_configurations"
    
    config_id = Column(Integer, primary_key=True, autoincrement=True)
    tenant_id = Column(String(50), nullable=False, unique=True)
    tenant_name = Column(String(128), nullable=False)
    industry_type = Column(String(64), nullable=False)
    configuration_template = Column(String(64))
    custom_settings = Column(JSON)
    branding = Column(JSON)
    feature_flags = Column(JSON)
    data_retention_days = Column(Integer, default=365)
    max_assets = Column(Integer, default=10000)
    max_users = Column(Integer, default=100)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())