import httpx
import json
import logging
from typing import Dict, Any, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

class WebSocketClient:
    """Client for publishing data to WebSocket service"""
    
    def __init__(self, websocket_service_url: str):
        self.base_url = websocket_service_url.rstrip('/')
        self.client = httpx.AsyncClient(timeout=10.0)
        
    async def publish_sensor_data(self, asset_id: str, sensor_type: str, value: float, unit: str, quality: str = "good"):
        """Publish sensor data to WebSocket subscribers"""
        try:
            data = {
                "asset_id": asset_id,
                "sensor_type": sensor_type,
                "value": value,
                "unit": unit,
                "timestamp": datetime.now().isoformat(),
                "quality": quality
            }
            
            response = await self.client.post(
                f"{self.base_url}/publish/sensor-data",
                json=data
            )
            
            if response.status_code == 200:
                logger.debug(f"Successfully published sensor data for {asset_id}:{sensor_type}")
                return True
            else:
                logger.error(f"Failed to publish sensor data: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            logger.error(f"Error publishing sensor data to WebSocket service: {e}")
            return False
            
    async def publish_alert(self, alert_data: Dict[str, Any]):
        """Publish alert to WebSocket subscribers"""
        try:
            response = await self.client.post(
                f"{self.base_url}/publish/alert",
                json=alert_data
            )
            
            if response.status_code == 200:
                logger.debug(f"Successfully published alert {alert_data.get('alert_id')}")
                return True
            else:
                logger.error(f"Failed to publish alert: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            logger.error(f"Error publishing alert to WebSocket service: {e}")
            return False
            
    async def publish_maintenance_update(self, maintenance_data: Dict[str, Any]):
        """Publish maintenance update to WebSocket subscribers"""
        try:
            response = await self.client.post(
                f"{self.base_url}/publish/maintenance",
                json=maintenance_data
            )
            
            if response.status_code == 200:
                logger.debug(f"Successfully published maintenance update {maintenance_data.get('work_order_id')}")
                return True
            else:
                logger.error(f"Failed to publish maintenance update: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            logger.error(f"Error publishing maintenance update to WebSocket service: {e}")
            return False
            
    async def close(self):
        """Close the HTTP client"""
        await self.client.aclose()