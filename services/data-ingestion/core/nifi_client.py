import aiohttp
import asyncio
import json
import logging
from typing import Dict, List, Any, Optional
from core.config import settings

logger = logging.getLogger(__name__)

class NiFiClient:
    """Client for interacting with Apache NiFi REST API"""
    
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip('/')
        self.session = None
        self._auth_token = None
    
    async def _get_session(self) -> aiohttp.ClientSession:
        """Get or create HTTP session with authentication"""
        if not self.session:
            connector = aiohttp.TCPConnector(limit=10)
            timeout = aiohttp.ClientTimeout(total=settings.HTTP_TIMEOUT_SECONDS)
            
            self.session = aiohttp.ClientSession(
                connector=connector,
                timeout=timeout,
                headers={
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            )
            
            # Authenticate if credentials are provided
            if settings.NIFI_USERNAME and settings.NIFI_PASSWORD:
                await self._authenticate()
        
        return self.session
    
    async def _authenticate(self):
        """Authenticate with NiFi using username/password"""
        try:
            auth_data = {
                'username': settings.NIFI_USERNAME,
                'password': settings.NIFI_PASSWORD
            }
            
            session = await self._get_session()
            async with session.post(f"{self.base_url}/access/token", json=auth_data) as response:
                if response.status == 201:
                    self._auth_token = await response.text()
                    # Add token to session headers
                    self.session.headers.update({
                        'Authorization': f'Bearer {self._auth_token}'
                    })
                    logger.info("Successfully authenticated with NiFi")
                else:
                    logger.warning(f"NiFi authentication failed with status {response.status}")
        
        except Exception as e:
            logger.error(f"Error authenticating with NiFi: {str(e)}")
    
    async def get_processors(self) -> List[Dict[str, Any]]:
        """Get all processors from NiFi"""
        try:
            session = await self._get_session()
            
            # First get the root process group ID
            async with session.get(f"{self.base_url}/flow/process-groups/root") as response:
                if response.status != 200:
                    logger.error(f"Failed to get root process group: {response.status}")
                    return []
                
                root_pg = await response.json()
                root_pg_id = root_pg['processGroupFlow']['id']
            
            # Get processors in the root process group
            async with session.get(f"{self.base_url}/process-groups/{root_pg_id}/processors") as response:
                if response.status == 200:
                    data = await response.json()
                    return data.get('processors', [])
                else:
                    logger.error(f"Failed to get processors: {response.status}")
                    return []
        
        except Exception as e:
            logger.error(f"Error getting NiFi processors: {str(e)}")
            return []
    
    async def create_processor(self, processor_config: Dict[str, Any]) -> Optional[str]:
        """Create a new processor in NiFi"""
        try:
            session = await self._get_session()
            
            # Get root process group ID
            async with session.get(f"{self.base_url}/flow/process-groups/root") as response:
                if response.status != 200:
                    logger.error("Failed to get root process group for processor creation")
                    return None
                
                root_pg = await response.json()
                root_pg_id = root_pg['processGroupFlow']['id']
            
            # Create processor payload
            processor_payload = {
                "revision": {"version": 0},
                "component": {
                    "type": processor_config.get("type", "org.apache.nifi.processors.standard.GenerateFlowFile"),
                    "name": processor_config.get("name", "Digital Twin Processor"),
                    "config": {
                        "properties": processor_config.get("properties", {}),
                        "schedulingStrategy": "TIMER_DRIVEN",
                        "schedulingPeriod": "30 sec",
                        "executionNode": "ALL",
                        "penaltyDuration": "30 sec",
                        "yieldDuration": "1 sec",
                        "bulletinLevel": "WARN",
                        "runDurationMillis": 0,
                        "concurrentlySchedulableTaskCount": 1
                    },
                    "position": {
                        "x": 100,
                        "y": 100
                    }
                }
            }
            
            async with session.post(
                f"{self.base_url}/process-groups/{root_pg_id}/processors",
                json=processor_payload
            ) as response:
                if response.status == 201:
                    result = await response.json()
                    processor_id = result['component']['id']
                    logger.info(f"Created NiFi processor: {processor_id}")
                    return processor_id
                else:
                    logger.error(f"Failed to create processor: {response.status}")
                    return None
        
        except Exception as e:
            logger.error(f"Error creating NiFi processor: {str(e)}")
            return None
    
    async def update_processor(self, processor_id: str, config_updates: Dict[str, Any]) -> bool:
        """Update an existing processor"""
        try:
            session = await self._get_session()
            
            # Get current processor state
            async with session.get(f"{self.base_url}/processors/{processor_id}") as response:
                if response.status != 200:
                    logger.error(f"Failed to get processor {processor_id}")
                    return False
                
                processor = await response.json()
                revision = processor['revision']
            
            # Update processor payload
            update_payload = {
                "revision": revision,
                "component": {
                    "id": processor_id,
                    "config": {
                        "properties": config_updates.get("properties", {})
                    }
                }
            }
            
            async with session.put(
                f"{self.base_url}/processors/{processor_id}",
                json=update_payload
            ) as response:
                if response.status == 200:
                    logger.info(f"Updated NiFi processor: {processor_id}")
                    return True
                else:
                    logger.error(f"Failed to update processor: {response.status}")
                    return False
        
        except Exception as e:
            logger.error(f"Error updating NiFi processor {processor_id}: {str(e)}")
            return False
    
    async def start_processor(self, processor_id: str) -> bool:
        """Start a processor"""
        return await self._change_processor_state(processor_id, "RUNNING")
    
    async def stop_processor(self, processor_id: str) -> bool:
        """Stop a processor"""
        return await self._change_processor_state(processor_id, "STOPPED")
    
    async def _change_processor_state(self, processor_id: str, state: str) -> bool:
        """Change processor state (RUNNING/STOPPED)"""
        try:
            session = await self._get_session()
            
            # Get current processor state for revision
            async with session.get(f"{self.base_url}/processors/{processor_id}") as response:
                if response.status != 200:
                    logger.error(f"Failed to get processor {processor_id}")
                    return False
                
                processor = await response.json()
                revision = processor['revision']
            
            # Change state payload
            state_payload = {
                "revision": revision,
                "component": {
                    "id": processor_id,
                    "state": state
                }
            }
            
            async with session.put(
                f"{self.base_url}/processors/{processor_id}/run-status",
                json=state_payload
            ) as response:
                if response.status == 200:
                    logger.info(f"Changed processor {processor_id} state to {state}")
                    return True
                else:
                    logger.error(f"Failed to change processor state: {response.status}")
                    return False
        
        except Exception as e:
            logger.error(f"Error changing processor {processor_id} state to {state}: {str(e)}")
            return False
    
    async def delete_processor(self, processor_id: str) -> bool:
        """Delete a processor"""
        try:
            session = await self._get_session()
            
            # First stop the processor
            await self.stop_processor(processor_id)
            
            # Get current processor state for revision
            async with session.get(f"{self.base_url}/processors/{processor_id}") as response:
                if response.status != 200:
                    logger.error(f"Failed to get processor {processor_id}")
                    return False
                
                processor = await response.json()
                revision = processor['revision']
            
            # Delete processor
            async with session.delete(
                f"{self.base_url}/processors/{processor_id}",
                params={"version": revision["version"]}
            ) as response:
                if response.status == 200:
                    logger.info(f"Deleted NiFi processor: {processor_id}")
                    return True
                else:
                    logger.error(f"Failed to delete processor: {response.status}")
                    return False
        
        except Exception as e:
            logger.error(f"Error deleting NiFi processor {processor_id}: {str(e)}")
            return False
    
    async def get_processor_status(self, processor_id: str) -> Optional[Dict[str, Any]]:
        """Get processor status and statistics"""
        try:
            session = await self._get_session()
            
            async with session.get(f"{self.base_url}/processors/{processor_id}/status") as response:
                if response.status == 200:
                    return await response.json()
                else:
                    logger.error(f"Failed to get processor status: {response.status}")
                    return None
        
        except Exception as e:
            logger.error(f"Error getting processor {processor_id} status: {str(e)}")
            return None
    
    async def close(self):
        """Close the HTTP session"""
        if self.session:
            await self.session.close()
            self.session = None