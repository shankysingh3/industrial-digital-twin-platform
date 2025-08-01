import os
from typing import Optional

class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql+asyncpg://dtuser:dtpassword@localhost:5433/digital_twin")
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6380")
    KAFKA_BOOTSTRAP_SERVERS: str = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
    
    # Service Configuration
    SERVICE_NAME: str = "alert-service"
    SERVICE_VERSION: str = "1.0.0"
    
    # Database Pool Settings
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20
    
    # Alert Processing Settings
    MAX_CONCURRENT_EVALUATIONS: int = 100
    ESCALATION_CHECK_INTERVAL: int = 300  # seconds
    
    # Notification Settings
    SMTP_HOST: str = os.getenv("SMTP_HOST", "localhost")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    
settings = Settings()