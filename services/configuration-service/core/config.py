import os
from typing import Optional

class Settings:
    PROJECT_NAME: str = "Configuration Service"
    PROJECT_VERSION: str = "1.0.0"
    
    # Database settings
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql://postgres:password@postgres:5432/digital_twin"
    )
    
    # API settings
    API_V1_STR: str = "/api/v1"
    
    # CORS settings
    BACKEND_CORS_ORIGINS: list = [
        "http://localhost:3000",
        "http://frontend:3000",
        "http://localhost:8080",
        "*"
    ]

settings = Settings()