"""
Digital Twin Platform - Dashboard Endpoints
Real-time dashboard data and KPIs
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import random

from api.v1.auth import get_current_user

router = APIRouter()


class AssetSummary(BaseModel):
    total_assets: int
    active_assets: int
    maintenance_assets: int
    offline_assets: int
    critical_assets: int


class AlertSummary(BaseModel):
    total_alerts: int
    critical_alerts: int
    high_alerts: int
    medium_alerts: int
    low_alerts: int
    unacknowledged_alerts: int


class MaintenanceSummary(BaseModel):
    scheduled_maintenance: int
    overdue_maintenance: int
    in_progress_maintenance: int
    completed_today: int
    upcoming_week: int


class PerformanceMetric(BaseModel):
    name: str
    value: float
    unit: str
    trend: str  # "up", "down", "stable"
    change_percent: float


class RecentAlert(BaseModel):
    alert_id: int
    asset_name: str
    alert_type: str
    severity: str
    message: str
    created_at: datetime
    acknowledged: bool


class DashboardOverview(BaseModel):
    assets: AssetSummary
    alerts: AlertSummary
    maintenance: MaintenanceSummary
    performance_metrics: List[PerformanceMetric]
    recent_alerts: List[RecentAlert]
    system_health: Dict[str, Any]


@router.get("/overview", response_model=DashboardOverview)
async def get_dashboard_overview(current_user: dict = Depends(get_current_user)):
    """Get dashboard overview with key metrics"""
    
    # TODO: Replace with actual database queries
    # Mock data for demonstration
    
    assets = AssetSummary(
        total_assets=1247,
        active_assets=1189,
        maintenance_assets=23,
        offline_assets=35,
        critical_assets=156
    )
    
    alerts = AlertSummary(
        total_alerts=47,
        critical_alerts=3,
        high_alerts=12,
        medium_alerts=22,
        low_alerts=10,
        unacknowledged_alerts=15
    )
    
    maintenance = MaintenanceSummary(
        scheduled_maintenance=18,
        overdue_maintenance=5,
        in_progress_maintenance=8,
        completed_today=12,
        upcoming_week=45
    )
    
    performance_metrics = [
        PerformanceMetric(
            name="Overall Equipment Effectiveness",
            value=87.5,
            unit="%",
            trend="up",
            change_percent=2.3
        ),
        PerformanceMetric(
            name="Energy Efficiency",
            value=92.1,
            unit="%", 
            trend="stable",
            change_percent=0.1
        ),
        PerformanceMetric(
            name="Production Rate",
            value=1456.7,
            unit="units/hour",
            trend="up",
            change_percent=1.8
        ),
        PerformanceMetric(
            name="Quality Index",
            value=98.2,
            unit="%",
            trend="down",
            change_percent=-0.5
        )
    ]
    
    recent_alerts = [
        RecentAlert(
            alert_id=1001,
            asset_name="Distillation Column T-101",
            alert_type="threshold_exceeded",
            severity="Critical",
            message="Temperature exceeded critical threshold (195°C)",
            created_at=datetime.utcnow() - timedelta(minutes=15),
            acknowledged=False
        ),
        RecentAlert(
            alert_id=1002,
            asset_name="Primary Clarifier PC-201", 
            alert_type="maintenance_due",
            severity="High",
            message="Scheduled maintenance overdue by 2 days",
            created_at=datetime.utcnow() - timedelta(hours=2),
            acknowledged=True
        ),
        RecentAlert(
            alert_id=1003,
            asset_name="Aeration Tank AT-301",
            alert_type="sensor_failure",
            severity="Medium",
            message="Dissolved oxygen sensor communication lost",
            created_at=datetime.utcnow() - timedelta(hours=4),
            acknowledged=False
        )
    ]
    
    system_health = {
        "database": "healthy",
        "redis": "healthy", 
        "kafka": "healthy",
        "nifi": "healthy",
        "overall_status": "healthy",
        "uptime_hours": 168.5,
        "cpu_usage": 45.2,
        "memory_usage": 62.8,
        "disk_usage": 78.1
    }
    
    return DashboardOverview(
        assets=assets,
        alerts=alerts,
        maintenance=maintenance,
        performance_metrics=performance_metrics,
        recent_alerts=recent_alerts,
        system_health=system_health
    )


@router.get("/assets/hierarchy")
async def get_asset_hierarchy(current_user: dict = Depends(get_current_user)):
    """Get asset hierarchy tree structure"""
    
    # TODO: Replace with actual database query
    # Mock hierarchical data
    hierarchy = {
        "id": "COMP001",
        "name": "Industrial Manufacturing Corp",
        "type": "Company",
        "level": 1,
        "status": "Active",
        "children": [
            {
                "id": "BU001",
                "name": "Petrochemical Division",
                "type": "Business",
                "level": 2,
                "status": "Active",
                "children": [
                    {
                        "id": "PLANT001",
                        "name": "Houston Refinery",
                        "type": "Plant",
                        "level": 3,
                        "status": "Active",
                        "children": [
                            {
                                "id": "SYS001",
                                "name": "Crude Distillation Unit",
                                "type": "System",
                                "level": 4,
                                "status": "Active",
                                "children": [
                                    {
                                        "id": "EQ001",
                                        "name": "Distillation Column T-101",
                                        "type": "Equipment",
                                        "level": 5,
                                        "status": "Active",
                                        "criticality": "Critical",
                                        "children": []
                                    }
                                ]
                            }
                        ]
                    }
                ]
            }
        ]
    }
    
    return hierarchy


@router.get("/alerts/recent")
async def get_recent_alerts(
    limit: int = 10,
    severity: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get recent alerts with optional filtering"""
    
    # TODO: Replace with actual database query
    # Mock alert data
    alerts = []
    severities = ["Critical", "High", "Medium", "Low"]
    alert_types = ["threshold_exceeded", "maintenance_due", "sensor_failure", "leak_detected"]
    
    for i in range(limit):
        alert_severity = severity if severity else random.choice(severities)
        alerts.append({
            "alert_id": 1000 + i,
            "asset_id": f"EQ{str(i+1).zfill(3)}",
            "asset_name": f"Equipment {i+1}",
            "alert_type": random.choice(alert_types),
            "severity": alert_severity,
            "message": f"Sample alert message {i+1}",
            "created_at": datetime.utcnow() - timedelta(minutes=i*15),
            "acknowledged": random.choice([True, False]),
            "acknowledged_by": "ops001" if random.choice([True, False]) else None
        })
    
    return alerts


@router.get("/maintenance/schedule")
async def get_maintenance_schedule(
    days_ahead: int = 7,
    current_user: dict = Depends(get_current_user)
):
    """Get upcoming maintenance schedule"""
    
    # TODO: Replace with actual database query
    # Mock maintenance data
    schedule = []
    maintenance_types = ["PM", "PdM", "CM"]
    
    for i in range(days_ahead):
        date = datetime.utcnow() + timedelta(days=i)
        schedule.append({
            "date": date.date(),
            "maintenance_items": [
                {
                    "maintenance_id": 2000 + i * 10 + j,
                    "asset_id": f"EQ{str(j+1).zfill(3)}",
                    "asset_name": f"Equipment {j+1}",
                    "maintenance_type": random.choice(maintenance_types),
                    "description": f"Scheduled maintenance for equipment {j+1}",
                    "estimated_duration": random.randint(2, 8),
                    "technician": "maint001",
                    "priority": random.choice(["Critical", "High", "Medium", "Low"])
                }
                for j in range(random.randint(1, 4))
            ]
        })
    
    return schedule


@router.get("/performance/trends")
async def get_performance_trends(
    metric: str = "oee",
    period_days: int = 30,
    current_user: dict = Depends(get_current_user)
):
    """Get performance trends over time"""
    
    # TODO: Replace with actual time-series data
    # Mock trend data
    trends = []
    base_value = 85.0
    
    for i in range(period_days):
        date = datetime.utcnow() - timedelta(days=period_days - i)
        # Add some random variation
        value = base_value + random.uniform(-5, 5)
        trends.append({
            "date": date.date(),
            "value": round(value, 2),
            "target": 90.0
        })
    
    return {
        "metric": metric,
        "period_days": period_days,
        "data": trends,
        "summary": {
            "average": round(sum(t["value"] for t in trends) / len(trends), 2),
            "min": min(t["value"] for t in trends),
            "max": max(t["value"] for t in trends),
            "trend": "stable"  # Could calculate actual trend
        }
    }