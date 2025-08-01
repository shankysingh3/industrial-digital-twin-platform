import asyncio
import json
import logging
from typing import Dict, Any
from aiokafka import AIOKafkaProducer
from aiokafka.errors import KafkaError
from core.config import settings

logger = logging.getLogger(__name__)

class KafkaProducer:
    """Kafka producer for sending real-time data to topics"""
    
    def __init__(self, bootstrap_servers: str):
        self.bootstrap_servers = bootstrap_servers
        self.producer = None
        self._connected = False
    
    async def connect(self):
        """Initialize and start the Kafka producer"""
        try:
            self.producer = AIOKafkaProducer(
                bootstrap_servers=self.bootstrap_servers,
                value_serializer=lambda x: json.dumps(x).encode('utf-8'),
                key_serializer=lambda x: x.encode('utf-8') if x else None,
                acks='all',  # Wait for all replicas to acknowledge
                retries=3,
                retry_backoff_ms=1000,
                request_timeout_ms=30000,
                max_batch_size=16384,
                linger_ms=10  # Small delay to allow batching
            )
            
            await self.producer.start()
            self._connected = True
            logger.info(f"Kafka producer connected to {self.bootstrap_servers}")
            
        except Exception as e:
            logger.error(f"Failed to connect Kafka producer: {str(e)}")
            self._connected = False
            raise
    
    async def send_data_point(self, data_point: Dict[str, Any]) -> bool:
        """Send a single data point to Kafka"""
        if not self._connected:
            await self.connect()
        
        try:
            # Use asset_id as the key for partitioning
            key = data_point.get('asset_id', 'unknown')
            
            # Add metadata
            message = {
                **data_point,
                'ingestion_timestamp': data_point.get('timestamp'),
                'service': 'data-ingestion'
            }
            
            # Send to data points topic
            await self.producer.send(
                settings.KAFKA_TOPIC_DATA_POINTS,
                value=message,
                key=key
            )
            
            logger.debug(f"Sent data point for asset {key} to Kafka")
            return True
            
        except KafkaError as e:
            logger.error(f"Kafka error sending data point: {str(e)}")
            return False
        except Exception as e:
            logger.error(f"Error sending data point to Kafka: {str(e)}")
            return False
    
    async def send_alert(self, alert_data: Dict[str, Any]) -> bool:
        """Send alert data to Kafka alerts topic"""
        if not self._connected:
            await self.connect()
        
        try:
            key = alert_data.get('asset_id', 'system')
            
            message = {
                **alert_data,
                'alert_timestamp': alert_data.get('created_at'),
                'service': 'data-ingestion'
            }
            
            await self.producer.send(
                settings.KAFKA_TOPIC_ALERTS,
                value=message,
                key=key
            )
            
            logger.info(f"Sent alert for asset {key} to Kafka")
            return True
            
        except KafkaError as e:
            logger.error(f"Kafka error sending alert: {str(e)}")
            return False
        except Exception as e:
            logger.error(f"Error sending alert to Kafka: {str(e)}")
            return False
    
    async def send_batch(self, data_points: list) -> int:
        """Send multiple data points in batch"""
        if not self._connected:
            await self.connect()
        
        successful_sends = 0
        
        try:
            # Create batch of send operations
            send_tasks = []
            for data_point in data_points:
                task = self.send_data_point(data_point)
                send_tasks.append(task)
            
            # Execute all sends concurrently
            results = await asyncio.gather(*send_tasks, return_exceptions=True)
            
            # Count successful sends
            for result in results:
                if result is True:
                    successful_sends += 1
                elif isinstance(result, Exception):
                    logger.error(f"Batch send error: {str(result)}")
            
            logger.info(f"Batch send completed: {successful_sends}/{len(data_points)} successful")
            
        except Exception as e:
            logger.error(f"Error in batch send: {str(e)}")
        
        return successful_sends
    
    async def flush(self):
        """Flush any pending messages"""
        if self.producer:
            try:
                await self.producer.flush()
                logger.debug("Kafka producer flushed")
            except Exception as e:
                logger.error(f"Error flushing Kafka producer: {str(e)}")
    
    async def close(self):
        """Close the Kafka producer"""
        if self.producer:
            try:
                await self.producer.stop()
                self._connected = False
                logger.info("Kafka producer closed")
            except Exception as e:
                logger.error(f"Error closing Kafka producer: {str(e)}")
    
    @property
    def is_connected(self) -> bool:
        """Check if producer is connected"""
        return self._connected
    
    async def get_metadata(self) -> Dict[str, Any]:
        """Get Kafka cluster metadata"""
        if not self._connected:
            await self.connect()
        
        try:
            if self.producer:
                # Get cluster metadata
                metadata = await self.producer.client.fetch_metadata()
                
                return {
                    "cluster_id": getattr(metadata, 'cluster_id', 'unknown'),
                    "brokers": [
                        {
                            "id": broker.nodeId,
                            "host": broker.host,
                            "port": broker.port
                        }
                        for broker in metadata.brokers
                    ],
                    "topics": list(metadata.topics.keys())
                }
            
        except Exception as e:
            logger.error(f"Error getting Kafka metadata: {str(e)}")
            return {}
    
    async def create_topics_if_not_exist(self):
        """Create required topics if they don't exist"""
        try:
            from kafka.admin import KafkaAdminClient, NewTopic
            from kafka.admin.config_resource import ConfigResource, ConfigResourceType
            
            admin_client = KafkaAdminClient(
                bootstrap_servers=self.bootstrap_servers,
                client_id='dt_data_ingestion'
            )
            
            # Define topics to create
            topics_to_create = [
                NewTopic(
                    name=settings.KAFKA_TOPIC_DATA_POINTS,
                    num_partitions=3,
                    replication_factor=1
                ),
                NewTopic(
                    name=settings.KAFKA_TOPIC_ALERTS,
                    num_partitions=2,
                    replication_factor=1
                )
            ]
            
            # Get existing topics
            existing_topics = admin_client.list_topics()
            
            # Filter out topics that already exist
            new_topics = [
                topic for topic in topics_to_create
                if topic.name not in existing_topics
            ]
            
            if new_topics:
                result = admin_client.create_topics(new_topics)
                
                # Wait for topics to be created
                for topic, future in result.topic_result.items():
                    try:
                        future.result()  # The result itself is None
                        logger.info(f"Created Kafka topic: {topic}")
                    except Exception as e:
                        logger.error(f"Failed to create topic {topic}: {str(e)}")
            else:
                logger.info("All required Kafka topics already exist")
            
            admin_client.close()
            
        except Exception as e:
            logger.error(f"Error creating Kafka topics: {str(e)}")
    
    async def health_check(self) -> Dict[str, Any]:
        """Perform health check on Kafka connection"""
        try:
            if not self._connected:
                return {
                    "status": "unhealthy",
                    "message": "Not connected to Kafka"
                }
            
            # Try to get metadata as a health check
            metadata = await self.get_metadata()
            
            if metadata:
                return {
                    "status": "healthy",
                    "message": "Kafka producer is connected and operational",
                    "cluster_info": {
                        "broker_count": len(metadata.get("brokers", [])),
                        "topic_count": len(metadata.get("topics", []))
                    }
                }
            else:
                return {
                    "status": "unhealthy",
                    "message": "Unable to fetch Kafka metadata"
                }
        
        except Exception as e:
            return {
                "status": "unhealthy",
                "message": f"Kafka health check failed: {str(e)}"
            }