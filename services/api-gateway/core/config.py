"""
Digital Twin Platform - Configuration Settings
Central configuration management using Pydantic Settings
"""

from pydantic_settings import BaseSettings
from typing import List, Optional
import os


class Settings(BaseSettings):
    """Application settings"""
    
    # Application
    APP_NAME: str = "Digital Twin Platform"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://dtuser:dtpassword@postgres:5432/digital_twin"
    DATABASE_POOL_SIZE: int = 20
    DATABASE_MAX_OVERFLOW: int = 30
    
    # Redis
    REDIS_URL: str = "redis://redis:6379"
    REDIS_DB_SESSIONS: int = 0
    REDIS_DB_CACHE: int = 1
    REDIS_EXPIRE_SESSIONS: int = 3600  # 1 hour
    REDIS_EXPIRE_CACHE: int = 300      # 5 minutes
    
    # Kafka
    KAFKA_BOOTSTRAP_SERVERS: str = "kafka:29092"
    KAFKA_TOPIC_ALERTS: str = "alerts"
    KAFKA_TOPIC_TIMESERIES: str = "timeseries_data"
    KAFKA_TOPIC_MAINTENANCE: str = "maintenance_events"
    
    # Authentication & Security
    SECRET_KEY: str = "your-secret-key-here-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    
    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:80",
        "http://frontend:3000"
    ]
    
    # Rate Limiting
    RATE_LIMIT_REQUESTS_PER_MINUTE: int = 60
    RATE_LIMIT_BURST: int = 100
    
    # WebSocket
    WEBSOCKET_HEARTBEAT_INTERVAL: int = 30
    WEBSOCKET_MAX_CONNECTIONS: int = 1000
    
    # External Services
    NIFI_API_URL: str = "http://nifi:8080/nifi-api"
    GRAFANA_URL: str = "http://grafana:3000"
    PROMETHEUS_URL: str = "http://prometheus:9090"
    
    # Email Configuration
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USERNAME: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    EMAIL_FROM: str = "noreply@digitaltwin.com"
    
    # File Upload
    MAX_FILE_SIZE_MB: int = 100
    ALLOWED_FILE_TYPES: List[str] = [
        "application/json",
        "text/csv",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ]
    
    # Monitoring & Logging
    LOG_LEVEL: str = "INFO"
    ENABLE_METRICS: bool = True
    METRICS_PORT: int = 9090
    
    # Multi-tenancy
    DEFAULT_TENANT_ID: str = "default"
    ENABLE_MULTI_TENANCY: bool = True
    
    # Cache Settings
    CACHE_TTL_SHORT: int = 60        # 1 minute
    CACHE_TTL_MEDIUM: int = 300      # 5 minutes  
    CACHE_TTL_LONG: int = 3600       # 1 hour
    
    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100
    
    # Asset Management
    MAX_ASSET_HIERARCHY_DEPTH: int = 9
    ASSET_BULK_UPLOAD_BATCH_SIZE: int = 1000
    
    # Time Series Data
    TIMESERIES_BATCH_SIZE: int = 10000
    TIMESERIES_RETENTION_DAYS: int = 365
    
    # Alerts
    ALERT_BATCH_SIZE: int = 100
    ALERT_PROCESSING_INTERVAL: int = 5  # seconds
    
    # Maintenance
    MAINTENANCE_LOOKAHEAD_DAYS: int = 30
    MAINTENANCE_OVERDUE_THRESHOLD_HOURS: int = 24
    
    # ML/AI
    ML_MODEL_CACHE_TTL: int = 3600
    ENABLE_PREDICTIVE_MAINTENANCE: bool = True
    
    class Config:
        env_file = ".env"
        case_sensitive = True


# Create global settings instance
settings = Settings()