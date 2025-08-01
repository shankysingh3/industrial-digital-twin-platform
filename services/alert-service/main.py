from fastapi import FastAPI, HTTPException, Depends, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func
from typing import List, Optional, Dict, Any
import uvicorn
from datetime import datetime, timedelta
import asyncio
import json

from core.database import get_db
from core.rule_engine import RuleEngine
from models.alert import Alert, AlertRule, AlertEscalation
from schemas.alert import (
    AlertCreate, AlertUpdate, AlertResponse,
    AlertRuleCreate, AlertRuleUpdate, AlertRuleResponse,
    AlertEscalationCreate, AlertEscalationResponse
)
from core.config import settings

app = FastAPI(
    title="Digital Twin Alert Service",
    description="Microservice for managing alerts and alert rules in the Digital Twin Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize rule engine
rule_engine = RuleEngine()

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "alert-service", "timestamp": datetime.utcnow()}

# Alert CRUD Operations
@app.get("/alerts", response_model=List[AlertResponse])
async def get_alerts(
    severity: Optional[str] = Query(None),
    asset_id: Optional[str] = Query(None),
    acknowledged: Optional[bool] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db)
):
    """Get all alerts with optional filtering"""
    query = select(Alert).order_by(Alert.created_at.desc())
    
    conditions = []
    if severity:
        conditions.append(Alert.severity == severity)
    if asset_id:
        conditions.append(Alert.asset_id == asset_id)
    if acknowledged is not None:
        conditions.append(Alert.acknowledged == acknowledged)
    
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    alerts = result.scalars().all()
    
    return alerts

@app.get("/alerts/{alert_id}", response_model=AlertResponse)
async def get_alert(alert_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific alert by ID"""
    query = select(Alert).where(Alert.alert_id == alert_id)
    result = await db.execute(query)
    alert = result.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    return alert

@app.post("/alerts", response_model=AlertResponse)
async def create_alert(
    alert_data: AlertCreate, 
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Create a new alert"""
    alert = Alert(**alert_data.dict())
    db.add(alert)
    await db.commit()
    await db.refresh(alert)
    
    # Trigger escalation process in background
    background_tasks.add_task(process_alert_escalation, alert.alert_id)
    
    return alert

@app.put("/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(
    alert_id: int,
    acknowledged_by: str,
    comments: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """Acknowledge an alert"""
    query = select(Alert).where(Alert.alert_id == alert_id)
    result = await db.execute(query)
    alert = result.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    alert.acknowledged = True
    alert.acknowledged_at = datetime.utcnow()
    alert.acknowledged_by = acknowledged_by
    if comments:
        alert.comments = comments
    
    await db.commit()
    await db.refresh(alert)
    
    return {"message": "Alert acknowledged successfully", "alert": alert}

@app.put("/alerts/{alert_id}/resolve")
async def resolve_alert(
    alert_id: int,
    resolved_by: str,
    resolution_comments: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """Resolve an alert"""
    query = select(Alert).where(Alert.alert_id == alert_id)
    result = await db.execute(query)
    alert = result.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    alert.status = "Resolved"
    alert.resolved_at = datetime.utcnow()
    alert.resolved_by = resolved_by
    if resolution_comments:
        alert.resolution_comments = resolution_comments
    
    await db.commit()
    await db.refresh(alert)
    
    return {"message": "Alert resolved successfully", "alert": alert}

# Alert Rules CRUD Operations
@app.get("/alert-rules", response_model=List[AlertRuleResponse])
async def get_alert_rules(
    asset_id: Optional[str] = Query(None),
    rule_type: Optional[str] = Query(None),
    enabled: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """Get all alert rules with optional filtering"""
    query = select(AlertRule)
    
    conditions = []
    if asset_id:
        conditions.append(AlertRule.asset_id == asset_id)
    if rule_type:
        conditions.append(AlertRule.rule_type == rule_type)
    if enabled is not None:
        conditions.append(AlertRule.enabled == enabled)
    
    if conditions:
        query = query.where(and_(*conditions))
    
    result = await db.execute(query)
    rules = result.scalars().all()
    
    return rules

@app.get("/alert-rules/{rule_id}", response_model=AlertRuleResponse)
async def get_alert_rule(rule_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific alert rule by ID"""
    query = select(AlertRule).where(AlertRule.rule_id == rule_id)
    result = await db.execute(query)
    rule = result.scalar_one_or_none()
    
    if not rule:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    
    return rule

@app.post("/alert-rules", response_model=AlertRuleResponse)
async def create_alert_rule(alert_rule_data: AlertRuleCreate, db: AsyncSession = Depends(get_db)):
    """Create a new alert rule"""
    rule = AlertRule(**alert_rule_data.dict())
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    
    # Register rule with rule engine
    rule_engine.register_rule(rule)
    
    return rule

@app.put("/alert-rules/{rule_id}", response_model=AlertRuleResponse)
async def update_alert_rule(
    rule_id: int,
    alert_rule_data: AlertRuleUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update an existing alert rule"""
    query = select(AlertRule).where(AlertRule.rule_id == rule_id)
    result = await db.execute(query)
    rule = result.scalar_one_or_none()
    
    if not rule:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    
    update_data = alert_rule_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(rule, field, value)
    
    rule.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(rule)
    
    # Update rule in rule engine
    rule_engine.update_rule(rule)
    
    return rule

@app.delete("/alert-rules/{rule_id}")
async def delete_alert_rule(rule_id: int, db: AsyncSession = Depends(get_db)):
    """Delete an alert rule"""
    query = select(AlertRule).where(AlertRule.rule_id == rule_id)
    result = await db.execute(query)
    rule = result.scalar_one_or_none()
    
    if not rule:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    
    # Remove from rule engine
    rule_engine.unregister_rule(rule_id)
    
    await db.delete(rule)
    await db.commit()
    
    return {"message": "Alert rule deleted successfully"}

@app.post("/alert-rules/{rule_id}/test")
async def test_alert_rule(
    rule_id: int,
    test_data: Dict[str, Any],
    db: AsyncSession = Depends(get_db)
):
    """Test an alert rule with sample data"""
    query = select(AlertRule).where(AlertRule.rule_id == rule_id)
    result = await db.execute(query)
    rule = result.scalar_one_or_none()
    
    if not rule:
        raise HTTPException(status_code=404, detail="Alert rule not found")
    
    # Test rule with provided data
    result = rule_engine.evaluate_rule(rule, test_data)
    
    return {
        "rule_id": rule_id,
        "test_data": test_data,
        "result": result,
        "would_trigger": result.get("triggered", False),
        "evaluation_details": result.get("details", {})
    }

# Alert Statistics
@app.get("/stats/summary")
async def get_alert_summary(db: AsyncSession = Depends(get_db)):
    """Get summary statistics about alerts"""
    # Total alerts
    total_query = select(func.count(Alert.alert_id))
    total_result = await db.execute(total_query)
    total_alerts = total_result.scalar()
    
    # Alerts by severity
    severity_query = select(Alert.severity, func.count(Alert.alert_id)).group_by(Alert.severity)
    severity_result = await db.execute(severity_query)
    severity_counts = dict(severity_result.all())
    
    # Unacknowledged alerts
    unacked_query = select(func.count(Alert.alert_id)).where(Alert.acknowledged == False)
    unacked_result = await db.execute(unacked_query)
    unacknowledged_count = unacked_result.scalar()
    
    # Recent alerts (last 24 hours)
    recent_query = select(func.count(Alert.alert_id)).where(
        Alert.created_at >= datetime.utcnow() - timedelta(hours=24)
    )
    recent_result = await db.execute(recent_query)
    recent_count = recent_result.scalar()
    
    return {
        "total_alerts": total_alerts,
        "by_severity": severity_counts,
        "unacknowledged_alerts": unacknowledged_count,
        "recent_alerts_24h": recent_count,
        "critical_alerts": severity_counts.get("Critical", 0),
        "high_alerts": severity_counts.get("High", 0),
        "medium_alerts": severity_counts.get("Medium", 0),
        "low_alerts": severity_counts.get("Low", 0)
    }

@app.get("/stats/trends")
async def get_alert_trends(days: int = Query(7, ge=1, le=30), db: AsyncSession = Depends(get_db)):
    """Get alert trends over specified number of days"""
    from sqlalchemy import text
    
    query = text("""
        SELECT 
            DATE(created_at) as date,
            COUNT(*) as count,
            severity
        FROM alerts 
        WHERE created_at >= NOW() - INTERVAL :days DAY
        GROUP BY DATE(created_at), severity
        ORDER BY date DESC
    """)
    
    result = await db.execute(query, {"days": days})
    trends = result.fetchall()
    
    # Format for frontend consumption
    trend_data = {}
    for row in trends:
        date_str = row.date.strftime("%Y-%m-%d")
        if date_str not in trend_data:
            trend_data[date_str] = {"total": 0}
        
        trend_data[date_str][row.severity.lower()] = row.count
        trend_data[date_str]["total"] += row.count
    
    return {"period_days": days, "trends": trend_data}

# Background task for alert escalation
async def process_alert_escalation(alert_id: int):
    """Process alert escalation based on configured rules"""
    # This would implement escalation logic
    # For now, just log the escalation
    print(f"Processing escalation for alert {alert_id}")

# Rule evaluation endpoint for real-time monitoring
@app.post("/evaluate-rules")
async def evaluate_rules_for_data(
    data_points: List[Dict[str, Any]],
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Evaluate all active rules against incoming data points"""
    triggered_alerts = []
    
    # Get all enabled rules
    rules_query = select(AlertRule).where(AlertRule.enabled == True)
    rules_result = await db.execute(rules_query)
    active_rules = rules_result.scalars().all()
    
    for data_point in data_points:
        for rule in active_rules:
            # Check if rule applies to this asset/data point
            if rule.asset_id and rule.asset_id != data_point.get("asset_id"):
                continue
            
            # Evaluate rule
            evaluation_result = rule_engine.evaluate_rule(rule, data_point)
            
            if evaluation_result.get("triggered", False):
                # Create alert
                alert_data = {
                    "asset_id": data_point.get("asset_id"),
                    "rule_id": rule.rule_id,
                    "alert_type": rule.rule_type,
                    "severity": rule.severity,
                    "message": evaluation_result.get("message", rule.message),
                    "data_point": data_point,
                    "evaluation_details": evaluation_result.get("details", {})
                }
                
                alert = Alert(**alert_data)
                db.add(alert)
                triggered_alerts.append(alert_data)
    
    if triggered_alerts:
        await db.commit()
    
    return {
        "evaluated_data_points": len(data_points),
        "evaluated_rules": len(active_rules),
        "triggered_alerts": len(triggered_alerts),
        "alerts": triggered_alerts
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)