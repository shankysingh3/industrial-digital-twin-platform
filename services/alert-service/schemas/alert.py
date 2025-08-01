from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime

# Alert Schemas
class AlertBase(BaseModel):
    asset_id: Optional[str] = None
    rule_id: Optional[int] = None
    alert_type: str
    severity: str
    message: str
    description: Optional[str] = None
    data_point: Optional[Dict[str, Any]] = None
    evaluation_details: Optional[Dict[str, Any]] = None

class AlertCreate(AlertBase):
    pass

class AlertUpdate(BaseModel):
    status: Optional[str] = None
    acknowledged: Optional[bool] = None
    comments: Optional[str] = None
    resolution_comments: Optional[str] = None

class AlertResponse(AlertBase):
    alert_id: int
    status: str
    acknowledged: bool
    acknowledged_at: Optional[datetime] = None
    acknowledged_by: Optional[str] = None
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[str] = None
    escalated: bool
    escalated_at: Optional[datetime] = None
    escalation_level: int
    comments: Optional[str] = None
    resolution_comments: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Alert Rule Schemas
class AlertRuleBase(BaseModel):
    rule_name: str
    description: Optional[str] = None
    asset_id: Optional[str] = None
    rule_type: str  # threshold, range, pattern, statistical, heartbeat, composite
    severity: str
    conditions: Dict[str, Any]
    message: str
    enabled: bool = True
    escalation_policy_id: Optional[int] = None
    cooldown_period: int = 300
    tags: Optional[Dict[str, Any]] = None

class AlertRuleCreate(AlertRuleBase):
    created_by: Optional[str] = None

class AlertRuleUpdate(BaseModel):
    rule_name: Optional[str] = None
    description: Optional[str] = None
    asset_id: Optional[str] = None
    rule_type: Optional[str] = None
    severity: Optional[str] = None
    conditions: Optional[Dict[str, Any]] = None
    message: Optional[str] = None
    enabled: Optional[bool] = None
    escalation_policy_id: Optional[int] = None
    cooldown_period: Optional[int] = None
    tags: Optional[Dict[str, Any]] = None
    updated_by: Optional[str] = None

class AlertRuleResponse(AlertRuleBase):
    rule_id: int
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None
    updated_by: Optional[str] = None
    
    class Config:
        from_attributes = True

# Escalation Policy Schemas
class AlertEscalationPolicyBase(BaseModel):
    policy_name: str
    description: Optional[str] = None
    escalation_steps: List[Dict[str, Any]]

class AlertEscalationPolicyCreate(AlertEscalationPolicyBase):
    created_by: Optional[str] = None

class AlertEscalationPolicyResponse(AlertEscalationPolicyBase):
    policy_id: int
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None
    
    class Config:
        from_attributes = True

# Escalation Schemas
class AlertEscalationCreate(BaseModel):
    alert_id: int
    escalation_level: int
    escalated_to: str
    escalation_method: str

class AlertEscalationResponse(AlertEscalationCreate):
    escalation_id: int
    escalation_time: datetime
    status: str
    response_time: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Rule Test Schema
class RuleTestRequest(BaseModel):
    test_data: Dict[str, Any]
    rule_conditions: Optional[Dict[str, Any]] = None

class RuleTestResponse(BaseModel):
    triggered: bool
    message: str
    details: Dict[str, Any]
    evaluation_time_ms: float