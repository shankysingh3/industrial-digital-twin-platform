from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from core.config import settings
from core.database import engine, Base
from api.v1 import hierarchy, metrics, rules, users

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    description="Configuration management service for Digital Twin Platform",
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set up CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(
    hierarchy.router,
    prefix=f"{settings.API_V1_STR}",
    tags=["hierarchy"]
)

app.include_router(
    metrics.router,
    prefix=f"{settings.API_V1_STR}",
    tags=["metrics"]
)

app.include_router(
    rules.router,
    prefix=f"{settings.API_V1_STR}/rules",
    tags=["rules"]
)

app.include_router(
    users.router,
    prefix=f"{settings.API_V1_STR}",
    tags=["users"]
)

@app.get("/")
async def root():
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.PROJECT_VERSION,
        "status": "healthy"
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.PROJECT_VERSION
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8006)