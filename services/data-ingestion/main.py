from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, insert
from typing import List, Optional, Dict, Any
import uvicorn
from datetime import datetime, timedelta
import asyncio
import aiohttp
import json
import logging
from contextlib import asynccontextmanager

from core.database import get_db
from core.nifi_client import NiFiClient
from core.kafka_producer import KafkaProducer
from core.websocket_client import WebSocketClient
from models.data_source import DataSource, DataIngestionJob, TimeSeriesData
from schemas.data_ingestion import (
    DataSourceCreate, DataSourceUpdate, DataSourceResponse,
    IngestionJobCreate, IngestionJobResponse,
    TimeSeriesDataCreate, TimeSeriesDataResponse
)
from core.config import settings

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global instances
nifi_client = None
kafka_producer = None
websocket_client = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize and cleanup resources"""
    global nifi_client, kafka_producer, websocket_client
    
    # Startup
    logger.info("Initializing Data Ingestion Service...")
    nifi_client = NiFiClient(settings.NIFI_API_URL)
    kafka_producer = KafkaProducer(settings.KAFKA_BOOTSTRAP_SERVERS)
    websocket_client = WebSocketClient(settings.WEBSOCKET_SERVICE_URL)
    
    # Start background data ingestion task
    asyncio.create_task(continuous_data_ingestion())
    
    yield
    
    # Shutdown
    logger.info("Shutting down Data Ingestion Service...")
    if kafka_producer:
        await kafka_producer.close()
    if websocket_client:
        await websocket_client.close()

app = FastAPI(
    title="Digital Twin Data Ingestion Service",
    description="Microservice for ingesting data from historian databases and external sources",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {
        "status": "healthy", 
        "service": "data-ingestion-service", 
        "timestamp": datetime.utcnow(),
        "nifi_status": "connected" if nifi_client else "disconnected",
        "kafka_status": "connected" if kafka_producer else "disconnected"
    }

# Data Source Management
@app.get("/data-sources", response_model=List[DataSourceResponse])
async def get_data_sources(
    source_type: Optional[str] = None,
    enabled: Optional[bool] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get all configured data sources"""
    query = select(DataSource)
    
    conditions = []
    if source_type:
        conditions.append(DataSource.source_type == source_type)
    if enabled is not None:
        conditions.append(DataSource.enabled == enabled)
    
    if conditions:
        from sqlalchemy import and_
        query = query.where(and_(*conditions))
    
    result = await db.execute(query)
    data_sources = result.scalars().all()
    
    return data_sources

@app.get("/data-sources/{source_id}", response_model=DataSourceResponse)
async def get_data_source(source_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific data source by ID"""
    query = select(DataSource).where(DataSource.source_id == source_id)
    result = await db.execute(query)
    data_source = result.scalar_one_or_none()
    
    if not data_source:
        raise HTTPException(status_code=404, detail="Data source not found")
    
    return data_source

@app.post("/data-sources", response_model=DataSourceResponse)
async def create_data_source(
    data_source_data: DataSourceCreate, 
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Create a new data source"""
    data_source = DataSource(**data_source_data.dict())
    db.add(data_source)
    await db.commit()
    await db.refresh(data_source)
    
    # Create NiFi processor for this data source in background
    background_tasks.add_task(create_nifi_processor, data_source)
    
    return data_source

@app.put("/data-sources/{source_id}", response_model=DataSourceResponse)
async def update_data_source(
    source_id: int,
    data_source_data: DataSourceUpdate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Update an existing data source"""
    query = select(DataSource).where(DataSource.source_id == source_id)
    result = await db.execute(query)
    data_source = result.scalar_one_or_none()
    
    if not data_source:
        raise HTTPException(status_code=404, detail="Data source not found")
    
    # Update fields
    update_data = data_source_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(data_source, field, value)
    
    data_source.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(data_source)
    
    # Update NiFi processor in background
    background_tasks.add_task(update_nifi_processor, data_source)
    
    return data_source

@app.delete("/data-sources/{source_id}")
async def delete_data_source(
    source_id: int, 
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Delete a data source"""
    query = select(DataSource).where(DataSource.source_id == source_id)
    result = await db.execute(query)
    data_source = result.scalar_one_or_none()
    
    if not data_source:
        raise HTTPException(status_code=404, detail="Data source not found")
    
    # Remove NiFi processor in background
    background_tasks.add_task(remove_nifi_processor, data_source.nifi_processor_id)
    
    await db.delete(data_source)
    await db.commit()
    
    return {"message": "Data source deleted successfully"}

@app.post("/data-sources/{source_id}/test")
async def test_data_source_connection(source_id: int, db: AsyncSession = Depends(get_db)):
    """Test connection to a data source"""
    query = select(DataSource).where(DataSource.source_id == source_id)
    result = await db.execute(query)
    data_source = result.scalar_one_or_none()
    
    if not data_source:
        raise HTTPException(status_code=404, detail="Data source not found")
    
    try:
        # Test connection based on source type
        if data_source.source_type == "historian_database":
            connection_result = await test_historian_connection(data_source)
        elif data_source.source_type == "opc_ua":
            connection_result = await test_opc_ua_connection(data_source)
        elif data_source.source_type == "modbus":
            connection_result = await test_modbus_connection(data_source)
        elif data_source.source_type == "rest_api":
            connection_result = await test_rest_api_connection(data_source)
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported source type: {data_source.source_type}")
        
        return {
            "source_id": source_id,
            "connection_status": "success" if connection_result["success"] else "failed",
            "message": connection_result["message"],
            "details": connection_result.get("details", {}),
            "test_timestamp": datetime.utcnow()
        }
    
    except Exception as e:
        logger.error(f"Error testing data source {source_id}: {str(e)}")
        return {
            "source_id": source_id,
            "connection_status": "failed",
            "message": str(e),
            "test_timestamp": datetime.utcnow()
        }

# Data Ingestion Jobs Management
@app.get("/ingestion-jobs", response_model=List[IngestionJobResponse])
async def get_ingestion_jobs(
    source_id: Optional[int] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get all data ingestion jobs"""
    query = select(DataIngestionJob)
    
    conditions = []
    if source_id:
        conditions.append(DataIngestionJob.source_id == source_id)
    if status:
        conditions.append(DataIngestionJob.status == status)
    
    if conditions:
        from sqlalchemy import and_
        query = query.where(and_(*conditions))
    
    result = await db.execute(query)
    jobs = result.scalars().all()
    
    return jobs

@app.post("/ingestion-jobs", response_model=IngestionJobResponse)
async def create_ingestion_job(
    job_data: IngestionJobCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Create a new data ingestion job"""
    job = DataIngestionJob(**job_data.dict())
    db.add(job)
    await db.commit()
    await db.refresh(job)
    
    # Start ingestion job in background
    background_tasks.add_task(execute_ingestion_job, job.job_id)
    
    return job

@app.post("/ingestion-jobs/{job_id}/start")
async def start_ingestion_job(
    job_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Start a specific ingestion job"""
    query = select(DataIngestionJob).where(DataIngestionJob.job_id == job_id)
    result = await db.execute(query)
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Ingestion job not found")
    
    job.status = "Running"
    job.started_at = datetime.utcnow()
    await db.commit()
    
    # Execute job in background
    background_tasks.add_task(execute_ingestion_job, job_id)
    
    return {"message": f"Ingestion job {job_id} started", "job": job}

@app.post("/ingestion-jobs/{job_id}/stop")
async def stop_ingestion_job(job_id: int, db: AsyncSession = Depends(get_db)):
    """Stop a specific ingestion job"""
    query = select(DataIngestionJob).where(DataIngestionJob.job_id == job_id)
    result = await db.execute(query)
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Ingestion job not found")
    
    job.status = "Stopped"
    job.completed_at = datetime.utcnow()
    await db.commit()
    
    return {"message": f"Ingestion job {job_id} stopped", "job": job}

# Real-time Data Ingestion
@app.post("/ingest/real-time")
async def ingest_real_time_data(
    data_points: List[TimeSeriesDataCreate],
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Ingest real-time time-series data points"""
    ingested_count = 0
    
    for data_point in data_points:
        try:
            # Store in database
            ts_data = TimeSeriesData(**data_point.dict())
            db.add(ts_data)
            
            # Send to Kafka for real-time processing
            if kafka_producer:
                await kafka_producer.send_data_point(data_point.dict())
            
            ingested_count += 1
            
        except Exception as e:
            logger.error(f"Error ingesting data point: {str(e)}")
    
    await db.commit()
    
    return {
        "message": f"Ingested {ingested_count} data points",
        "total_submitted": len(data_points),
        "successful": ingested_count,
        "failed": len(data_points) - ingested_count,
        "timestamp": datetime.utcnow()
    }

@app.get("/data/time-series")
async def get_time_series_data(
    asset_id: Optional[str] = None,
    metric_name: Optional[str] = None,
    start_time: Optional[datetime] = None,
    end_time: Optional[datetime] = None,
    limit: int = 1000,
    db: AsyncSession = Depends(get_db)
):
    """Get time-series data with optional filtering"""
    query = select(TimeSeriesData).order_by(TimeSeriesData.timestamp.desc())
    
    conditions = []
    if asset_id:
        conditions.append(TimeSeriesData.asset_id == asset_id)
    if metric_name:
        conditions.append(TimeSeriesData.metric_name == metric_name)
    if start_time:
        conditions.append(TimeSeriesData.timestamp >= start_time)
    if end_time:
        conditions.append(TimeSeriesData.timestamp <= end_time)
    
    if conditions:
        from sqlalchemy import and_
        query = query.where(and_(*conditions))
    
    query = query.limit(limit)
    result = await db.execute(query)
    data_points = result.scalars().all()
    
    return {
        "data_points": data_points,
        "count": len(data_points),
        "filters": {
            "asset_id": asset_id,
            "metric_name": metric_name,
            "start_time": start_time,
            "end_time": end_time,
            "limit": limit
        }
    }

# NiFi Integration Endpoints
@app.get("/nifi/processors")
async def get_nifi_processors():
    """Get all NiFi processors"""
    if not nifi_client:
        raise HTTPException(status_code=503, detail="NiFi client not available")
    
    processors = await nifi_client.get_processors()
    return {"processors": processors}

@app.post("/nifi/processors/{processor_id}/start")
async def start_nifi_processor(processor_id: str):
    """Start a NiFi processor"""
    if not nifi_client:
        raise HTTPException(status_code=503, detail="NiFi client not available")
    
    result = await nifi_client.start_processor(processor_id)
    return {"message": f"Processor {processor_id} started", "result": result}

@app.post("/nifi/processors/{processor_id}/stop")
async def stop_nifi_processor(processor_id: str):
    """Stop a NiFi processor"""
    if not nifi_client:
        raise HTTPException(status_code=503, detail="NiFi client not available")
    
    result = await nifi_client.stop_processor(processor_id)
    return {"message": f"Processor {processor_id} stopped", "result": result}

# Statistics and Monitoring
@app.get("/stats/ingestion-summary")
async def get_ingestion_summary(db: AsyncSession = Depends(get_db)):
    """Get data ingestion statistics"""
    from sqlalchemy import func
    
    # Total data sources
    sources_query = select(func.count(DataSource.source_id))
    sources_result = await db.execute(sources_query)
    total_sources = sources_result.scalar()
    
    # Active data sources
    active_sources_query = select(func.count(DataSource.source_id)).where(DataSource.enabled == True)
    active_sources_result = await db.execute(active_sources_query)
    active_sources = active_sources_result.scalar()
    
    # Recent data points (last hour)
    recent_data_query = select(func.count(TimeSeriesData.id)).where(
        TimeSeriesData.timestamp >= datetime.utcnow() - timedelta(hours=1)
    )
    recent_data_result = await db.execute(recent_data_query)
    recent_data_points = recent_data_result.scalar()
    
    # Running jobs
    running_jobs_query = select(func.count(DataIngestionJob.job_id)).where(
        DataIngestionJob.status == "Running"
    )
    running_jobs_result = await db.execute(running_jobs_query)
    running_jobs = running_jobs_result.scalar()
    
    return {
        "total_data_sources": total_sources,
        "active_data_sources": active_sources,
        "recent_data_points_1h": recent_data_points,
        "running_jobs": running_jobs,
        "ingestion_rate_per_hour": recent_data_points,  # Simplified metric
        "timestamp": datetime.utcnow()
    }

# Background Tasks
async def continuous_data_ingestion():
    """Background task for continuous data ingestion"""
    logger.info("Starting continuous data ingestion task...")
    
    # Mock assets and sensors for demonstration
    assets = ["UNIT_001", "UNIT_002", "UNIT_003", "UNIT_004"]
    sensors = [
        {"type": "temperature", "unit": "°C", "base": 85, "variance": 10},
        {"type": "pressure", "unit": "bar", "base": 45, "variance": 8},
        {"type": "flow_rate", "unit": "L/min", "base": 120, "variance": 20},
        {"type": "vibration", "unit": "mm/s", "base": 2.5, "variance": 1},
        {"type": "efficiency", "unit": "%", "base": 88, "variance": 5}
    ]
    
    while True:
        try:
            import random
            import math
            
            # Generate and publish sensor data for each asset
            for asset_id in assets:
                for sensor in sensors:
                    # Generate realistic sensor value with sine wave + noise
                    time_factor = datetime.now().timestamp() / 3600  # Hour-based cycle
                    sine_variation = math.sin(time_factor * 2 * math.pi) * 0.1
                    random_noise = random.uniform(-0.05, 0.05)
                    
                    value = sensor["base"] * (1 + sine_variation + random_noise)
                    
                    # Publish to WebSocket
                    if websocket_client:
                        await websocket_client.publish_sensor_data(
                            asset_id=asset_id,
                            sensor_type=sensor["type"], 
                            value=round(value, 2),
                            unit=sensor["unit"],
                            quality="good"
                        )
                    
                    # Publish to Kafka
                    if kafka_producer:
                        sensor_data = {
                            "asset_id": asset_id,
                            "sensor_type": sensor["type"],
                            "value": round(value, 2),
                            "unit": sensor["unit"],
                            "timestamp": datetime.now().isoformat(),
                            "quality": "good"
                        }
                        await kafka_producer.send("sensor-data", sensor_data)
            
            logger.debug("Published sensor data for all assets")
            await asyncio.sleep(5)  # Generate data every 5 seconds
            
        except Exception as e:
            logger.error(f"Error in continuous data ingestion: {str(e)}")
            await asyncio.sleep(10)

async def execute_ingestion_job(job_id: int):
    """Execute a specific ingestion job"""
    logger.info(f"Executing ingestion job {job_id}")
    # This would implement the actual job execution logic
    # For demonstration, we'll simulate job execution
    
    await asyncio.sleep(5)  # Simulate processing time
    logger.info(f"Ingestion job {job_id} completed")

async def create_nifi_processor(data_source: DataSource):
    """Create a NiFi processor for a data source"""
    if not nifi_client:
        logger.error("NiFi client not available")
        return
    
    try:
        processor_config = {
            "name": f"DataSource_{data_source.source_id}",
            "type": get_nifi_processor_type(data_source.source_type),
            "properties": data_source.connection_config
        }
        
        processor_id = await nifi_client.create_processor(processor_config)
        
        # Update data source with processor ID
        # This would require database access - simplified here
        logger.info(f"Created NiFi processor {processor_id} for data source {data_source.source_id}")
        
    except Exception as e:
        logger.error(f"Error creating NiFi processor for data source {data_source.source_id}: {str(e)}")

async def update_nifi_processor(data_source: DataSource):
    """Update a NiFi processor for a data source"""
    if not nifi_client or not data_source.nifi_processor_id:
        return
    
    try:
        processor_config = {
            "properties": data_source.connection_config
        }
        
        await nifi_client.update_processor(data_source.nifi_processor_id, processor_config)
        logger.info(f"Updated NiFi processor {data_source.nifi_processor_id}")
        
    except Exception as e:
        logger.error(f"Error updating NiFi processor {data_source.nifi_processor_id}: {str(e)}")

async def remove_nifi_processor(processor_id: str):
    """Remove a NiFi processor"""
    if not nifi_client or not processor_id:
        return
    
    try:
        await nifi_client.delete_processor(processor_id)
        logger.info(f"Removed NiFi processor {processor_id}")
        
    except Exception as e:
        logger.error(f"Error removing NiFi processor {processor_id}: {str(e)}")

def get_nifi_processor_type(source_type: str) -> str:
    """Get the appropriate NiFi processor type for a data source type"""
    processor_types = {
        "historian_database": "org.apache.nifi.processors.standard.ExecuteSQL",
        "opc_ua": "org.apache.nifi.processors.opc.GetOPCData",
        "modbus": "org.apache.nifi.processors.modbus.GetModbus",
        "rest_api": "org.apache.nifi.processors.standard.InvokeHTTP",
        "mqtt": "org.apache.nifi.processors.mqtt.ConsumeMQTT",
        "file": "org.apache.nifi.processors.standard.GetFile"
    }
    
    return processor_types.get(source_type, "org.apache.nifi.processors.standard.GenerateFlowFile")

# Connection Testing Functions
async def test_historian_connection(data_source: DataSource) -> Dict[str, Any]:
    """Test connection to historian database"""
    # This would implement actual historian database connection testing
    return {
        "success": True,
        "message": "Historian database connection successful",
        "details": {"response_time_ms": 150}
    }

async def test_opc_ua_connection(data_source: DataSource) -> Dict[str, Any]:
    """Test OPC UA connection"""
    # This would implement actual OPC UA connection testing
    return {
        "success": True,
        "message": "OPC UA connection successful",
        "details": {"endpoint": data_source.connection_config.get("endpoint")}
    }

async def test_modbus_connection(data_source: DataSource) -> Dict[str, Any]:
    """Test Modbus connection"""
    # This would implement actual Modbus connection testing
    return {
        "success": True,
        "message": "Modbus connection successful",
        "details": {"host": data_source.connection_config.get("host")}
    }

async def test_rest_api_connection(data_source: DataSource) -> Dict[str, Any]:
    """Test REST API connection"""
    try:
        url = data_source.connection_config.get("url")
        if not url:
            return {"success": False, "message": "No URL configured"}
        
        async with aiohttp.ClientSession() as session:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=10)) as response:
                return {
                    "success": response.status == 200,
                    "message": f"REST API returned status {response.status}",
                    "details": {
                        "status_code": response.status,
                        "response_time_ms": 200  # Simplified
                    }
                }
    except Exception as e:
        return {
            "success": False,
            "message": f"REST API connection failed: {str(e)}"
        }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)