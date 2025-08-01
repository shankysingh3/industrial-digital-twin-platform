from sqlalchemy import Column, String, Text, DateTime, JSON, ForeignKey, Integer, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from core.database import Base
from datetime import datetime

class Alert(Base):
    __tablename__ = "alerts"
    
    alert_id = Column(Integer, primary_key=True, autoincrement=True)
    asset_id = Column(String(50))
    rule_id = Column(Integer, ForeignKey("alert_rules.rule_id"))
    alert_type = Column(String(100), nullable=False)
    severity = Column(String(50), nullable=False)
    status = Column(String(50), default="Active")
    message = Column(Text, nullable=False)
    description = Column(Text)
    data_point = Column(JSON)
    evaluation_details = Column(JSON)
    acknowledged = Column(Boolean, default=False)
    acknowledged_at = Column(DateTime)
    acknowledged_by = Column(String(50))
    resolved_at = Column(DateTime)
    resolved_by = Column(String(50))
    escalated = Column(Boolean, default=False)
    escalated_at = Column(DateTime)
    escalation_level = Column(Integer, default=0)
    comments = Column(Text)
    resolution_comments = Column(Text)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    rule = relationship("AlertRule", back_populates="alerts")

class AlertRule(Base):
    __tablename__ = "alert_rules"
    
    rule_id = Column(Integer, primary_key=True, autoincrement=True)
    rule_name = Column(String(255), nullable=False)
    description = Column(Text)
    asset_id = Column(String(50))
    rule_type = Column(String(50), nullable=False)  # threshold, range, pattern, statistical, heartbeat, composite
    severity = Column(String(50), nullable=False)
    conditions = Column(JSON, nullable=False)
    message = Column(Text, nullable=False)
    enabled = Column(Boolean, default=True)
    escalation_policy_id = Column(Integer, ForeignKey("alert_escalation_policies.policy_id"))
    cooldown_period = Column(Integer, default=300)  # seconds
    tags = Column(JSON)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    created_by = Column(String(50))
    updated_by = Column(String(50))
    
    # Relationships
    alerts = relationship("Alert", back_populates="rule")
    escalation_policy = relationship("AlertEscalationPolicy", back_populates="rules")

class AlertEscalationPolicy(Base):
    __tablename__ = "alert_escalation_policies"
    
    policy_id = Column(Integer, primary_key=True, autoincrement=True)
    policy_name = Column(String(255), nullable=False)
    description = Column(Text)
    escalation_steps = Column(JSON, nullable=False)  # Array of escalation steps
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    created_by = Column(String(50))
    
    # Relationships
    rules = relationship("AlertRule", back_populates="escalation_policy")

class AlertEscalation(Base):
    __tablename__ = "alert_escalations"
    
    escalation_id = Column(Integer, primary_key=True, autoincrement=True)
    alert_id = Column(Integer, ForeignKey("alerts.alert_id"), nullable=False)
    escalation_level = Column(Integer, nullable=False)
    escalation_time = Column(DateTime, default=func.now())
    escalated_to = Column(String(255))  # Email, phone, user_id, etc.
    escalation_method = Column(String(50))  # email, sms, phone, slack, etc.
    status = Column(String(50), default="Pending")  # Pending, Sent, Failed, Acknowledged
    response_time = Column(DateTime)
    created_at = Column(DateTime, default=func.now())