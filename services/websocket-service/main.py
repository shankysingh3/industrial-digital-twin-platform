import asyncio
import json
import logging
from datetime import datetime
from typing import Dict, List, Set
import uuid

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import redis.asyncio as redis
from kafka import KafkaConsumer
import threading
import uvicorn
from pydantic import BaseModel

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Digital Twin WebSocket Service", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.user_subscriptions: Dict[str, Set[str]] = {}  # user_id -> set of channels
        
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.user_subscriptions[user_id] = set()
        logger.info(f"User {user_id} connected")
        
    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        if user_id in self.user_subscriptions:
            del self.user_subscriptions[user_id]
        logger.info(f"User {user_id} disconnected")
        
    def subscribe(self, user_id: str, channel: str):
        if user_id in self.user_subscriptions:
            self.user_subscriptions[user_id].add(channel)
            logger.info(f"User {user_id} subscribed to {channel}")
            
    def unsubscribe(self, user_id: str, channel: str):
        if user_id in self.user_subscriptions:
            self.user_subscriptions[user_id].discard(channel)
            logger.info(f"User {user_id} unsubscribed from {channel}")
            
    async def send_personal_message(self, message: str, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_text(message)
            except Exception as e:
                logger.error(f"Error sending message to {user_id}: {e}")
                self.disconnect(user_id)
                
    async def broadcast_to_channel(self, message: str, channel: str):
        disconnected_users = []
        for user_id, channels in self.user_subscriptions.items():
            if channel in channels and user_id in self.active_connections:
                try:
                    await self.active_connections[user_id].send_text(message)
                except Exception as e:
                    logger.error(f"Error broadcasting to {user_id}: {e}")
                    disconnected_users.append(user_id)
                    
        # Clean up disconnected users
        for user_id in disconnected_users:
            self.disconnect(user_id)

manager = ConnectionManager()

# Redis connection
redis_client = None

async def get_redis():
    global redis_client
    if redis_client is None:
        redis_client = redis.Redis(host='redis', port=6379, decode_responses=True)
    return redis_client

# Message models
class WebSocketMessage(BaseModel):
    type: str
    channel: str = None
    data: dict = None

class SensorData(BaseModel):
    asset_id: str
    sensor_type: str
    value: float
    unit: str
    timestamp: datetime
    quality: str = "good"

# WebSocket endpoint
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    
    # Send initial connection confirmation
    await manager.send_personal_message(
        json.dumps({
            "type": "connection",
            "status": "connected",
            "user_id": user_id,
            "timestamp": datetime.now().isoformat()
        }),
        user_id
    )
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message["type"] == "subscribe":
                manager.subscribe(user_id, message["channel"])
                await manager.send_personal_message(
                    json.dumps({
                        "type": "subscription",
                        "status": "subscribed",
                        "channel": message["channel"]
                    }),
                    user_id
                )
            elif message["type"] == "unsubscribe":
                manager.unsubscribe(user_id, message["channel"])
                await manager.send_personal_message(
                    json.dumps({
                        "type": "subscription",
                        "status": "unsubscribed",
                        "channel": message["channel"]
                    }),
                    user_id
                )
            elif message["type"] == "ping":
                await manager.send_personal_message(
                    json.dumps({
                        "type": "pong",
                        "timestamp": datetime.now().isoformat()
                    }),
                    user_id
                )
                
    except WebSocketDisconnect:
        manager.disconnect(user_id)
    except Exception as e:
        logger.error(f"WebSocket error for user {user_id}: {e}")
        manager.disconnect(user_id)

# API endpoints for publishing data
@app.post("/publish/sensor-data")
async def publish_sensor_data(data: SensorData):
    """Publish sensor data to WebSocket subscribers"""
    try:
        message = {
            "type": "sensor_data",
            "data": {
                "asset_id": data.asset_id,
                "sensor_type": data.sensor_type,
                "value": data.value,
                "unit": data.unit,
                "timestamp": data.timestamp.isoformat(),
                "quality": data.quality
            }
        }
        
        # Broadcast to all subscribers of the asset channel
        await manager.broadcast_to_channel(
            json.dumps(message),
            f"asset:{data.asset_id}"
        )
        
        # Broadcast to all subscribers of the sensor type channel
        await manager.broadcast_to_channel(
            json.dumps(message),
            f"sensor:{data.sensor_type}"
        )
        
        # Store in Redis for historical data
        redis_conn = await get_redis()
        await redis_conn.lpush(
            f"sensor_data:{data.asset_id}:{data.sensor_type}",
            json.dumps(message["data"])
        )
        # Keep only last 1000 entries
        await redis_conn.ltrim(f"sensor_data:{data.asset_id}:{data.sensor_type}", 0, 999)
        
        return {"status": "published", "asset_id": data.asset_id}
        
    except Exception as e:
        logger.error(f"Error publishing sensor data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/publish/alert")
async def publish_alert(alert_data: dict):
    """Publish alert to WebSocket subscribers"""
    try:
        message = {
            "type": "alert",
            "data": alert_data
        }
        
        # Broadcast to alert channel
        await manager.broadcast_to_channel(
            json.dumps(message),
            "alerts"
        )
        
        # Broadcast to asset-specific channel if asset_id provided
        if "asset_id" in alert_data:
            await manager.broadcast_to_channel(
                json.dumps(message),
                f"asset:{alert_data['asset_id']}"
            )
            
        return {"status": "published", "alert_id": alert_data.get("alert_id")}
        
    except Exception as e:
        logger.error(f"Error publishing alert: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/publish/maintenance")
async def publish_maintenance_update(maintenance_data: dict):
    """Publish maintenance update to WebSocket subscribers"""
    try:
        message = {
            "type": "maintenance",
            "data": maintenance_data
        }
        
        # Broadcast to maintenance channel
        await manager.broadcast_to_channel(
            json.dumps(message),
            "maintenance"
        )
        
        return {"status": "published", "work_order_id": maintenance_data.get("work_order_id")}
        
    except Exception as e:
        logger.error(f"Error publishing maintenance update: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/connections")
async def get_active_connections():
    """Get info about active WebSocket connections"""
    return {
        "active_connections": len(manager.active_connections),
        "subscriptions": {
            user_id: list(channels) 
            for user_id, channels in manager.user_subscriptions.items()
        }
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "websocket-service"}

# Background task to simulate real-time data
async def generate_mock_data():
    """Generate mock sensor data for demonstration"""
    import random
    import math
    
    assets = ["UNIT_001", "UNIT_002", "UNIT_003", "UNIT_004"]
    sensors = ["temperature", "pressure", "flow_rate", "vibration", "efficiency"]
    
    while True:
        try:
            for asset in assets:
                for sensor in sensors:
                    # Generate realistic sensor values with some variation
                    base_values = {
                        "temperature": 85,
                        "pressure": 45,
                        "flow_rate": 120,
                        "vibration": 2.5,
                        "efficiency": 88
                    }
                    
                    # Add sine wave variation + random noise
                    time_factor = datetime.now().timestamp() / 3600  # Hour-based cycle
                    sine_variation = math.sin(time_factor * 2 * math.pi) * 0.1
                    random_noise = random.uniform(-0.05, 0.05)
                    
                    value = base_values[sensor] * (1 + sine_variation + random_noise)
                    
                    sensor_data = SensorData(
                        asset_id=asset,
                        sensor_type=sensor,
                        value=round(value, 2),
                        unit={"temperature": "°C", "pressure": "bar", "flow_rate": "L/min", 
                              "vibration": "mm/s", "efficiency": "%"}[sensor],
                        timestamp=datetime.now(),
                        quality="good"
                    )
                    
                    # Publish the data
                    await publish_sensor_data(sensor_data)
                    
            await asyncio.sleep(5)  # Generate data every 5 seconds
            
        except Exception as e:
            logger.error(f"Error generating mock data: {e}")
            await asyncio.sleep(10)

# Kafka consumer for real data ingestion
def start_kafka_consumer():
    """Start Kafka consumer in background thread"""
    def consume_kafka():
        try:
            consumer = KafkaConsumer(
                'sensor-data',
                'alerts',
                'maintenance-updates',
                bootstrap_servers=['kafka:9092'],
                value_deserializer=lambda x: json.loads(x.decode('utf-8'))
            )
            
            for message in consumer:
                topic = message.topic
                data = message.value
                
                # Route message based on topic
                if topic == 'sensor-data':
                    asyncio.create_task(publish_sensor_data(SensorData(**data)))
                elif topic == 'alerts':
                    asyncio.create_task(publish_alert(data))
                elif topic == 'maintenance-updates':
                    asyncio.create_task(publish_maintenance_update(data))
                    
        except Exception as e:
            logger.error(f"Kafka consumer error: {e}")
    
    consumer_thread = threading.Thread(target=consume_kafka, daemon=True)
    consumer_thread.start()
    logger.info("Kafka consumer started")

@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    logger.info("Starting WebSocket service...")
    
    # Start Kafka consumer
    try:
        start_kafka_consumer()
    except Exception as e:
        logger.warning(f"Could not start Kafka consumer: {e}")
    
    # Start mock data generation in background
    asyncio.create_task(generate_mock_data())
    logger.info("Mock data generation started")

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8015,
        log_level="info"
    )