"""
Digital Twin Platform - WebSocket Manager
Real-time communication manager for live data streaming
"""

from fastapi import WebSocket, WebSocketDisconnect
import json
import asyncio
import logging
import time
from typing import Dict, List, Set, Any
from datetime import datetime

from .redis_client import redis_client
from .config import settings

logger = logging.getLogger(__name__)


class WebSocketManager:
    """Manages WebSocket connections and real-time data broadcasting"""
    
    def __init__(self):
        # Active connections: client_id -> WebSocket
        self.connections: Dict[str, WebSocket] = {}
        
        # Client subscriptions: client_id -> set of channels
        self.subscriptions: Dict[str, Set[str]] = {}
        
        # Channel subscribers: channel -> set of client_ids  
        self.channels: Dict[str, Set[str]] = {}
        
        # Connection metadata
        self.connection_metadata: Dict[str, Dict[str, Any]] = {}
        
        # Broadcasting task reference
        self.broadcast_task = None
        
    async def connect(self, websocket: WebSocket, client_id: str):
        """Accept new WebSocket connection"""
        try:
            await websocket.accept()
            self.connections[client_id] = websocket
            self.subscriptions[client_id] = set()
            
            # Store connection metadata
            self.connection_metadata[client_id] = {
                "connected_at": datetime.utcnow(),
                "last_activity": datetime.utcnow(),
                "message_count": 0
            }
            
            logger.info(f"WebSocket client {client_id} connected")
            
            # Send welcome message
            await self.send_message(client_id, {
                "type": "connection",
                "status": "connected",
                "client_id": client_id,
                "timestamp": datetime.utcnow().isoformat()
            })
            
        except Exception as e:
            logger.error(f"Failed to connect WebSocket client {client_id}: {e}")
            raise
    
    def disconnect(self, client_id: str):
        """Remove WebSocket connection"""
        try:
            # Remove from all channels
            if client_id in self.subscriptions:
                for channel in self.subscriptions[client_id].copy():
                    self._unsubscribe_from_channel(client_id, channel)
            
            # Clean up
            self.connections.pop(client_id, None)
            self.subscriptions.pop(client_id, None)
            self.connection_metadata.pop(client_id, None)
            
            logger.info(f"WebSocket client {client_id} disconnected")
            
        except Exception as e:
            logger.error(f"Error disconnecting client {client_id}: {e}")
    
    async def send_message(self, client_id: str, message: Dict[str, Any]) -> bool:
        """Send message to specific client"""
        try:
            if client_id not in self.connections:
                return False
                
            websocket = self.connections[client_id]
            message_str = json.dumps(message, default=str)
            
            await websocket.send_text(message_str)
            
            # Update metadata
            if client_id in self.connection_metadata:
                self.connection_metadata[client_id]["last_activity"] = datetime.utcnow()
                self.connection_metadata[client_id]["message_count"] += 1
            
            return True
            
        except WebSocketDisconnect:
            self.disconnect(client_id)
            return False
        except Exception as e:
            logger.error(f"Failed to send message to {client_id}: {e}")
            self.disconnect(client_id)
            return False
    
    async def broadcast_to_channel(self, channel: str, message: Dict[str, Any]) -> int:
        """Broadcast message to all clients subscribed to channel"""
        if channel not in self.channels:
            return 0
            
        subscribers = self.channels[channel].copy()
        sent_count = 0
        
        for client_id in subscribers:
            success = await self.send_message(client_id, message)
            if success:
                sent_count += 1
        
        return sent_count
    
    async def subscribe_to_channel(self, client_id: str, channel: str):
        """Subscribe client to a channel"""
        try:
            if client_id not in self.connections:
                return False
            
            # Add to client subscriptions
            self.subscriptions[client_id].add(channel)
            
            # Add to channel subscribers
            if channel not in self.channels:
                self.channels[channel] = set()
            self.channels[channel].add(client_id)
            
            logger.info(f"Client {client_id} subscribed to channel {channel}")
            
            # Send confirmation
            await self.send_message(client_id, {
                "type": "subscription",
                "action": "subscribed",
                "channel": channel,
                "timestamp": datetime.utcnow().isoformat()
            })
            
            return True
            
        except Exception as e:
            logger.error(f"Failed to subscribe {client_id} to {channel}: {e}")
            return False
    
    async def unsubscribe_from_channel(self, client_id: str, channel: str):
        """Unsubscribe client from a channel"""
        try:
            self._unsubscribe_from_channel(client_id, channel)
            
            # Send confirmation
            if client_id in self.connections:
                await self.send_message(client_id, {
                    "type": "subscription",
                    "action": "unsubscribed", 
                    "channel": channel,
                    "timestamp": datetime.utcnow().isoformat()
                })
            
        except Exception as e:
            logger.error(f"Failed to unsubscribe {client_id} from {channel}: {e}")
    
    def _unsubscribe_from_channel(self, client_id: str, channel: str):
        """Internal unsubscribe method"""
        # Remove from client subscriptions
        if client_id in self.subscriptions:
            self.subscriptions[client_id].discard(channel)
        
        # Remove from channel subscribers
        if channel in self.channels:
            self.channels[channel].discard(client_id)
            
            # Clean up empty channels
            if not self.channels[channel]:
                del self.channels[channel]
        
        logger.info(f"Client {client_id} unsubscribed from channel {channel}")
    
    async def start_broadcasting(self):
        """Start background task for broadcasting real-time data"""
        self.broadcast_task = asyncio.create_task(self._broadcast_loop())
    
    async def _broadcast_loop(self):
        """Background loop for processing real-time data"""
        logger.info("Starting WebSocket broadcast loop")
        
        try:
            # Subscribe to Redis channels for real-time data
            pubsub = await redis_client.subscribe_realtime([
                "alerts", "time_series", "maintenance", "asset_status"
            ])
            
            if not pubsub:
                logger.error("Failed to subscribe to Redis channels")
                return
            
            async for message in pubsub.listen():
                if message["type"] == "message":
                    await self._handle_broadcast_message(message)
                    
        except Exception as e:
            logger.error(f"Broadcast loop error: {e}")
        finally:
            logger.info("WebSocket broadcast loop ended")
    
    async def _handle_broadcast_message(self, redis_message):
        """Handle incoming Redis broadcast message"""
        try:
            channel = redis_message["channel"].replace("realtime:", "")
            data = json.loads(redis_message["data"])
            
            # Add metadata
            broadcast_message = {
                "type": "broadcast",
                "channel": channel,
                "data": data,
                "timestamp": datetime.utcnow().isoformat()
            }
            
            # Broadcast to subscribed clients
            sent_count = await self.broadcast_to_channel(channel, broadcast_message)
            
            if sent_count > 0:
                logger.debug(f"Broadcasted to {sent_count} clients on channel {channel}")
                
        except Exception as e:
            logger.error(f"Failed to handle broadcast message: {e}")
    
    async def send_heartbeat(self):
        """Send heartbeat to all connected clients"""
        heartbeat_message = {
            "type": "heartbeat",
            "timestamp": datetime.utcnow().isoformat(),
            "server_time": time.time()
        }
        
        disconnected_clients = []
        for client_id in self.connections.keys():
            success = await self.send_message(client_id, heartbeat_message)
            if not success:
                disconnected_clients.append(client_id)
        
        # Clean up disconnected clients
        for client_id in disconnected_clients:
            self.disconnect(client_id)
    
    def get_connection_count(self) -> int:
        """Get current connection count"""
        return len(self.connections)
    
    def get_channel_stats(self) -> Dict[str, int]:
        """Get channel subscription statistics"""
        return {channel: len(subscribers) for channel, subscribers in self.channels.items()}
    
    def get_client_info(self, client_id: str) -> Dict[str, Any]:
        """Get client connection information"""
        if client_id not in self.connection_metadata:
            return {}
        
        metadata = self.connection_metadata[client_id]
        return {
            "client_id": client_id,
            "connected": client_id in self.connections,
            "connected_at": metadata.get("connected_at"),
            "last_activity": metadata.get("last_activity"),
            "message_count": metadata.get("message_count", 0),
            "subscriptions": list(self.subscriptions.get(client_id, set()))
        }
    
    async def cleanup_stale_connections(self, max_idle_minutes: int = 30):
        """Clean up stale connections"""
        cutoff_time = datetime.utcnow().timestamp() - (max_idle_minutes * 60)
        stale_clients = []
        
        for client_id, metadata in self.connection_metadata.items():
            last_activity = metadata.get("last_activity", datetime.utcnow())
            if last_activity.timestamp() < cutoff_time:
                stale_clients.append(client_id)
        
        for client_id in stale_clients:
            logger.info(f"Cleaning up stale connection: {client_id}")
            self.disconnect(client_id)
        
        return len(stale_clients)


# Global WebSocket manager instance
websocket_manager = WebSocketManager()