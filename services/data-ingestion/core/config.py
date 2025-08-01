import os
from typing import Optional

class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql+asyncpg://dtuser:dtpassword@localhost:5433/digital_twin")
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6380")
    KAFKA_BOOTSTRAP_SERVERS: str = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
    NIFI_API_URL: str = os.getenv("NIFI_API_URL", "http://localhost:9090/nifi-api")
    WEBSOCKET_SERVICE_URL: str = os.getenv("WEBSOCKET_SERVICE_URL", "http://localhost:8015")
    
    # Service Configuration
    SERVICE_NAME: str = "data-ingestion-service"
    SERVICE_VERSION: str = "1.0.0"
    
    # Database Pool Settings
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20
    
    # Data Ingestion Settings
    BATCH_SIZE: int = 1000
    INGESTION_INTERVAL_SECONDS: int = 30
    MAX_CONCURRENT_JOBS: int = 10
    
    # NiFi Settings
    NIFI_USERNAME: str = os.getenv("NIFI_USERNAME", "admin")
    NIFI_PASSWORD: str = os.getenv("NIFI_PASSWORD", "ctsBtRBKHRAx69EqUghvvgEvjnaLjFEB")
    
    # Kafka Settings
    KAFKA_TOPIC_DATA_POINTS: str = "dt-data-points"
    KAFKA_TOPIC_ALERTS: str = "dt-alerts"
    
    # Connection Timeouts
    CONNECTION_TIMEOUT_SECONDS: int = 30
    HTTP_TIMEOUT_SECONDS: int = 60
    
settings = Settings()