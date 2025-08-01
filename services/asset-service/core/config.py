import os
from typing import Optional

class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql+asyncpg://dtuser:dtpassword@localhost:5433/digital_twin")
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6380")
    KAFKA_BOOTSTRAP_SERVERS: str = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
    
    # Service Configuration
    SERVICE_NAME: str = "asset-service"
    SERVICE_VERSION: str = "1.0.0"
    
    # Database Pool Settings
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20
    
    # API Settings
    API_PREFIX: str = "/api/v1"
    
settings = Settings()