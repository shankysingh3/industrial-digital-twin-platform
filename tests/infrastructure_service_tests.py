#!/usr/bin/env python3
"""
Infrastructure Service Testing Scripts for Digital Twin Platform
Tests all 13 Docker services for ADNOC deployment readiness
"""

import asyncio
import aiohttp
import asyncpg
import redis.asyncio as redis
import json
import logging
import time
import socket
import subprocess
import os
from datetime import datetime
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@dataclass
class ServiceConfig:
    """Configuration for each service"""
    name: str
    host: str
    port: int
    protocol: str
    health_endpoint: Optional[str] = None
    auth: Optional[Dict[str, str]] = None
    timeout: int = 30

class InfrastructureServiceTests:
    """Comprehensive infrastructure service tests for Digital Twin Platform"""
    
    def __init__(self):
        self.services = self._initialize_service_configs()
        self.test_results = {}
        self.session = None
        
    def _initialize_service_configs(self) -> Dict[str, ServiceConfig]:
        """Initialize all service configurations"""
        return {
            # Database Services
            'postgresql': ServiceConfig(
                name='PostgreSQL/TimescaleDB',
                host='localhost',
                port=5433,
                protocol='tcp',
                timeout=10
            ),
            'redis': ServiceConfig(
                name='Redis Cache',
                host='localhost',
                port=6379,
                protocol='tcp',
                timeout=5
            ),
            
            # Message Streaming
            'kafka': ServiceConfig(
                name='Apache Kafka',
                host='localhost',
                port=9092,
                protocol='tcp',
                timeout=10
            ),
            'zookeeper': ServiceConfig(
                name='Apache Zookeeper',
                host='localhost',
                port=2181,
                protocol='tcp',
                timeout=5
            ),
            
            # Data Integration
            'nifi': ServiceConfig(
                name='Apache NiFi',
                host='localhost',
                port=8080,
                protocol='http',
                health_endpoint='/nifi-api/system-diagnostics',
                timeout=15
            ),
            
            # Backend Services
            'api_gateway': ServiceConfig(
                name='API Gateway',
                host='localhost',
                port=8000,
                protocol='http',
                health_endpoint='/health',
                timeout=10
            ),
            'asset_service': ServiceConfig(
                name='Asset Service',
                host='localhost',
                port=8001,
                protocol='http',
                health_endpoint='/health',
                timeout=10
            ),
            'alert_service': ServiceConfig(
                name='Alert Service',
                host='localhost',
                port=8002,
                protocol='http',
                health_endpoint='/health',
                timeout=10
            ),
            'data_ingestion': ServiceConfig(
                name='Data Ingestion Service',
                host='localhost',
                port=8003,
                protocol='http',
                health_endpoint='/health',
                timeout=10
            ),
            'websocket_service': ServiceConfig(
                name='WebSocket Service',
                host='localhost',
                port=8004,
                protocol='ws',
                health_endpoint='/health',
                timeout=10
            ),
            'ml_service': ServiceConfig(
                name='ML Service',
                host='localhost',
                port=8005,
                protocol='http',
                health_endpoint='/health',
                timeout=10
            ),
            'notification_service': ServiceConfig(
                name='Notification Service',
                host='localhost',
                port=8006,
                protocol='http',
                health_endpoint='/health',
                timeout=10
            ),
            'configuration_service': ServiceConfig(
                name='Configuration Service',
                host='localhost',
                port=8007,
                protocol='http',
                health_endpoint='/health',
                timeout=10
            ),
            
            # Frontend
            'frontend': ServiceConfig(
                name='React Frontend',
                host='localhost',
                port=3010,
                protocol='http',
                health_endpoint='/',
                timeout=10
            )
        }
    
    async def setup_session(self):
        """Setup HTTP session for API calls"""
        timeout = aiohttp.ClientTimeout(total=30)
        self.session = aiohttp.ClientSession(timeout=timeout)
        logger.info("HTTP session initialized")
    
    async def cleanup_session(self):
        """Cleanup HTTP session"""
        if self.session:
            await self.session.close()
            logger.info("HTTP session closed")
    
    # =========================================================================
    # DOCKER CONTAINER TESTS
    # =========================================================================
    
    async def test_docker_container_status(self):
        """Test that all Docker containers are running"""
        logger.info("Testing Docker container status...")
        
        try:
            # Get running containers
            result = subprocess.run(
                ['docker', 'ps', '--format', 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'],
                capture_output=True, text=True, timeout=10
            )
            
            if result.returncode != 0:
                raise Exception(f"Docker command failed: {result.stderr}")
            
            container_output = result.stdout
            logger.info("Docker containers status:")
            logger.info(container_output)
            
            # Expected container names from docker-compose.yml
            expected_containers = [
                'digital-twin-directory-postgres-1',
                'digital-twin-directory-redis-1',
                'digital-twin-directory-zookeeper-1',
                'digital-twin-directory-kafka-1',
                'digital-twin-directory-nifi-1',
                'digital-twin-directory-api-gateway-1',
                'digital-twin-directory-asset-service-1',
                'digital-twin-directory-alert-service-1',
                'digital-twin-directory-data-ingestion-1',
                'digital-twin-directory-websocket-service-1',
                'digital-twin-directory-ml-service-1',
                'digital-twin-directory-notification-service-1',
                'digital-twin-directory-configuration-service-1',
                'digital-twin-directory-frontend-1'
            ]
            
            running_containers = []
            for line in container_output.split('\n')[1:]:  # Skip header
                if line.strip():
                    container_name = line.split('\t')[0].strip()
                    if container_name != 'NAMES':
                        running_containers.append(container_name)
            
            missing_containers = []
            for container in expected_containers:
                if container not in running_containers:
                    missing_containers.append(container)
            
            if missing_containers:
                logger.warning(f"Missing containers: {missing_containers}")
                return False, missing_containers
            
            logger.info("✓ All Docker containers are running")
            return True, running_containers
            
        except Exception as e:
            logger.error(f"Docker container status check failed: {e}")
            return False, str(e)
    
    # =========================================================================
    # NETWORK CONNECTIVITY TESTS
    # =========================================================================
    
    async def test_port_connectivity(self, service_name: str, config: ServiceConfig) -> bool:
        """Test TCP port connectivity for a service"""
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(config.timeout)
            result = sock.connect_ex((config.host, config.port))
            sock.close()
            
            if result == 0:
                logger.info(f"✓ {service_name} port {config.port} is accessible")
                return True
            else:
                logger.error(f"✗ {service_name} port {config.port} is not accessible")
                return False
                
        except Exception as e:
            logger.error(f"✗ {service_name} connectivity test failed: {e}")
            return False
    
    async def test_all_port_connectivity(self):
        """Test port connectivity for all services"""
        logger.info("Testing port connectivity for all services...")
        
        connectivity_results = {}
        for service_name, config in self.services.items():
            connectivity_results[service_name] = await self.test_port_connectivity(service_name, config)
        
        failed_services = [name for name, result in connectivity_results.items() if not result]
        
        if failed_services:
            logger.error(f"Services with connectivity issues: {failed_services}")
            return False, connectivity_results
        
        logger.info("✓ All services are network accessible")
        return True, connectivity_results
    
    # =========================================================================
    # DATABASE SERVICE TESTS
    # =========================================================================
    
    async def test_postgresql_connection(self):
        """Test PostgreSQL/TimescaleDB connection and basic operations"""
        logger.info("Testing PostgreSQL/TimescaleDB connection...")
        
        try:
            connection = await asyncpg.connect(
                host='localhost',
                port=5433,
                database='digital_twin',
                user='dtuser',
                password='dtpassword'
            )
            
            # Test basic query
            version = await connection.fetchval('SELECT version()')
            logger.info(f"PostgreSQL version: {version[:100]}...")
            
            # Test TimescaleDB extension
            timescale_version = await connection.fetchval(
                "SELECT extversion FROM pg_extension WHERE extname = 'timescaledb'"
            )
            
            if timescale_version:
                logger.info(f"TimescaleDB version: {timescale_version}")
            else:
                logger.warning("TimescaleDB extension not found")
            
            # Test hypertable existence
            hypertables = await connection.fetch("""
                SELECT table_name FROM _timescaledb_catalog.hypertable
            """)
            
            logger.info(f"Hypertables found: {[ht['table_name'] for ht in hypertables]}")
            
            # Test table count
            table_count = await connection.fetchval("""
                SELECT COUNT(*) FROM information_schema.tables 
                WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
            """)
            
            logger.info(f"Database tables count: {table_count}")
            
            await connection.close()
            logger.info("✓ PostgreSQL/TimescaleDB connection successful")
            return True
            
        except Exception as e:
            logger.error(f"✗ PostgreSQL connection failed: {e}")
            return False
    
    async def test_redis_connection(self):
        """Test Redis connection and basic operations"""
        logger.info("Testing Redis connection...")
        
        try:
            redis_client = redis.Redis(host='localhost', port=6379, decode_responses=True)
            
            # Test ping
            pong = await redis_client.ping()
            if not pong:
                raise Exception("Redis ping failed")
            
            # Test set/get operations
            test_key = 'digital_twin_test'
            test_value = f'test_value_{datetime.now().isoformat()}'
            
            await redis_client.set(test_key, test_value, ex=60)  # Expire in 60 seconds
            retrieved_value = await redis_client.get(test_key)
            
            if retrieved_value != test_value:
                raise Exception("Redis set/get operation failed")
            
            # Get Redis info
            info = await redis_client.info()
            logger.info(f"Redis version: {info.get('redis_version', 'unknown')}")
            logger.info(f"Redis memory usage: {info.get('used_memory_human', 'unknown')}")
            
            # Cleanup test key
            await redis_client.delete(test_key)
            await redis_client.close()
            
            logger.info("✓ Redis connection and operations successful")
            return True
            
        except Exception as e:
            logger.error(f"✗ Redis connection failed: {e}")
            return False
    
    # =========================================================================
    # HTTP SERVICE TESTS
    # =========================================================================
    
    async def test_http_service_health(self, service_name: str, config: ServiceConfig) -> Tuple[bool, Dict]:
        """Test HTTP service health endpoint"""
        if config.protocol != 'http' or not config.health_endpoint:
            return True, {'status': 'skipped', 'reason': 'not an HTTP service with health endpoint'}
        
        try:
            url = f"http://{config.host}:{config.port}{config.health_endpoint}"
            
            async with self.session.get(url, timeout=config.timeout) as response:
                status_code = response.status
                
                if status_code == 200:
                    try:
                        data = await response.json()
                        logger.info(f"✓ {service_name} health check passed")
                        return True, {'status': 'healthy', 'data': data, 'status_code': status_code}
                    except:
                        # Some services might return non-JSON responses
                        text = await response.text()
                        logger.info(f"✓ {service_name} health check passed (non-JSON response)")
                        return True, {'status': 'healthy', 'response': text[:200], 'status_code': status_code}
                else:
                    logger.error(f"✗ {service_name} health check failed with status {status_code}")
                    return False, {'status': 'unhealthy', 'status_code': status_code}
                    
        except asyncio.TimeoutError:
            logger.error(f"✗ {service_name} health check timed out")
            return False, {'status': 'timeout'}
        except Exception as e:
            logger.error(f"✗ {service_name} health check failed: {e}")
            return False, {'status': 'error', 'error': str(e)}
    
    async def test_all_http_services(self):
        """Test all HTTP service health endpoints"""
        logger.info("Testing HTTP service health endpoints...")
        
        health_results = {}
        for service_name, config in self.services.items():
            if config.protocol == 'http' and config.health_endpoint:
                success, details = await self.test_http_service_health(service_name, config)
                health_results[service_name] = {
                    'success': success,
                    'details': details
                }
        
        failed_services = [name for name, result in health_results.items() if not result['success']]
        
        if failed_services:
            logger.error(f"HTTP services with health check failures: {failed_services}")
            return False, health_results
        
        logger.info("✓ All HTTP service health checks passed")
        return True, health_results
    
    # =========================================================================
    # KAFKA SERVICE TESTS
    # =========================================================================
    
    async def test_kafka_connectivity(self):
        """Test Kafka connectivity and basic operations"""
        logger.info("Testing Kafka connectivity...")
        
        try:
            # Test Kafka using basic socket connection first
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(10)
            result = sock.connect_ex(('localhost', 9092))
            sock.close()
            
            if result != 0:
                raise Exception("Kafka port 9092 is not accessible")
            
            # Try to connect to Kafka using kafka-python (if available)
            try:
                import kafka
                from kafka import KafkaProducer, KafkaConsumer
                from kafka.admin import KafkaAdminClient, NewTopic
                
                # Test producer
                producer = KafkaProducer(
                    bootstrap_servers=['localhost:9092'],
                    value_serializer=lambda v: json.dumps(v).encode('utf-8'),
                    request_timeout_ms=10000
                )
                
                # Send test message
                test_topic = 'digital_twin_test'
                test_message = {
                    'timestamp': datetime.now().isoformat(),
                    'message': 'Infrastructure test message',
                    'service': 'infrastructure_test'
                }
                
                future = producer.send(test_topic, test_message)
                record_metadata = future.get(timeout=10)
                
                logger.info(f"Kafka test message sent to topic: {record_metadata.topic}")
                logger.info(f"Partition: {record_metadata.partition}, Offset: {record_metadata.offset}")
                
                producer.close()
                
                # Test admin operations
                admin_client = KafkaAdminClient(
                    bootstrap_servers=['localhost:9092'],
                    request_timeout_ms=10000
                )
                
                # List topics
                metadata = admin_client.list_consumer_groups()
                logger.info("Kafka admin client connected successfully")
                
                admin_client.close()
                
                logger.info("✓ Kafka connectivity and operations successful")
                return True
                
            except ImportError:
                logger.warning("kafka-python not available, using basic connectivity test")
                logger.info("✓ Kafka basic connectivity successful")
                return True
                
        except Exception as e:
            logger.error(f"✗ Kafka connectivity test failed: {e}")
            return False
    
    # =========================================================================
    # NIFI SERVICE TESTS
    # =========================================================================
    
    async def test_nifi_api(self):
        """Test NiFi API and basic operations"""
        logger.info("Testing NiFi API...")
        
        try:
            # Test NiFi system diagnostics
            url = "http://localhost:8080/nifi-api/system-diagnostics"
            
            async with self.session.get(url, timeout=15) as response:
                if response.status != 200:
                    raise Exception(f"NiFi API returned status {response.status}")
                
                data = await response.json()
                
                # Extract system information
                system_diagnostics = data.get('systemDiagnostics', {})
                aggregate_snapshot = system_diagnostics.get('aggregateSnapshot', {})
                
                logger.info(f"NiFi version: {aggregate_snapshot.get('versionInfo', {}).get('niFiVersion', 'unknown')}")
                logger.info(f"Total memory: {aggregate_snapshot.get('totalNonHeap', 'unknown')}")
                logger.info(f"Available processors: {aggregate_snapshot.get('availableProcessors', 'unknown')}")
            
            # Test process groups endpoint
            url = "http://localhost:8080/nifi-api/flow/process-groups/root"
            
            async with self.session.get(url, timeout=10) as response:
                if response.status != 200:
                    raise Exception(f"NiFi process groups API returned status {response.status}")
                
                data = await response.json()
                process_group_flow = data.get('processGroupFlow', {})
                breadcrumb = process_group_flow.get('breadcrumb', {})
                
                logger.info(f"NiFi root process group: {breadcrumb.get('breadcrumb', {}).get('name', 'root')}")
            
            logger.info("✓ NiFi API tests successful")
            return True
            
        except Exception as e:
            logger.error(f"✗ NiFi API test failed: {e}")
            return False
    
    # =========================================================================
    # SERVICE INTEGRATION TESTS
    # =========================================================================
    
    async def test_service_integration(self):
        """Test integration between services"""
        logger.info("Testing service integration...")
        
        integration_results = {}
        
        try:
            # Test API Gateway to Backend Services integration
            logger.info("Testing API Gateway integration...")
            
            # Test asset service through API gateway
            url = "http://localhost:8000/api/v1/assets/health"
            try:
                async with self.session.get(url, timeout=10) as response:
                    if response.status == 200:
                        logger.info("✓ API Gateway -> Asset Service integration working")
                        integration_results['api_gateway_asset'] = True
                    else:
                        logger.warning(f"API Gateway -> Asset Service returned {response.status}")
                        integration_results['api_gateway_asset'] = False
            except Exception as e:
                logger.warning(f"API Gateway -> Asset Service integration failed: {e}")
                integration_results['api_gateway_asset'] = False
            
            # Test Database -> Backend Services integration
            logger.info("Testing Database integration with backend services...")
            
            # Test if services can connect to database
            db_integration_services = ['asset_service', 'alert_service', 'configuration_service']
            
            for service in db_integration_services:
                service_config = self.services.get(service)
                if service_config and service_config.health_endpoint:
                    url = f"http://{service_config.host}:{service_config.port}{service_config.health_endpoint}"
                    try:
                        async with self.session.get(url, timeout=10) as response:
                            if response.status == 200:
                                integration_results[f'database_{service}'] = True
                            else:
                                integration_results[f'database_{service}'] = False
                    except:
                        integration_results[f'database_{service}'] = False
            
            # Test Redis integration
            logger.info("Testing Redis integration...")
            try:
                redis_client = redis.Redis(host='localhost', port=6379, decode_responses=True)
                await redis_client.ping()
                
                # Test session storage simulation
                session_key = 'test_session_integration'
                session_data = json.dumps({
                    'user_id': 'test_user',
                    'timestamp': datetime.now().isoformat(),
                    'test': True
                })
                
                await redis_client.set(session_key, session_data, ex=60)
                retrieved_data = await redis_client.get(session_key)
                
                if retrieved_data:
                    integration_results['redis_session'] = True
                    logger.info("✓ Redis session integration working")
                else:
                    integration_results['redis_session'] = False
                
                await redis_client.delete(session_key)
                await redis_client.close()
                
            except Exception as e:
                logger.warning(f"Redis integration test failed: {e}")
                integration_results['redis_session'] = False
            
            failed_integrations = [name for name, result in integration_results.items() if not result]
            
            if failed_integrations:
                logger.warning(f"Integration tests with issues: {failed_integrations}")
                return False, integration_results
            
            logger.info("✓ Service integration tests passed")
            return True, integration_results
            
        except Exception as e:
            logger.error(f"Service integration tests failed: {e}")
            return False, {'error': str(e)}
    
    # =========================================================================
    # PERFORMANCE TESTS
    # =========================================================================
    
    async def test_service_performance(self):
        """Test basic service performance metrics"""
        logger.info("Testing service performance...")
        
        performance_results = {}
        
        # Test database query performance
        try:
            connection = await asyncpg.connect(
                host='localhost', port=5433, database='digital_twin',
                user='dtuser', password='dtpassword'
            )
            
            start_time = time.time()
            result = await connection.fetchval('SELECT COUNT(*) FROM information_schema.tables')
            db_query_time = time.time() - start_time
            
            performance_results['database_query_time'] = db_query_time
            logger.info(f"Database query time: {db_query_time:.3f}s")
            
            await connection.close()
            
        except Exception as e:
            logger.warning(f"Database performance test failed: {e}")
            performance_results['database_query_time'] = None
        
        # Test Redis performance
        try:
            redis_client = redis.Redis(host='localhost', port=6379, decode_responses=True)
            
            start_time = time.time()
            await redis_client.ping()
            redis_ping_time = time.time() - start_time
            
            performance_results['redis_ping_time'] = redis_ping_time
            logger.info(f"Redis ping time: {redis_ping_time:.3f}s")
            
            await redis_client.close()
            
        except Exception as e:
            logger.warning(f"Redis performance test failed: {e}")
            performance_results['redis_ping_time'] = None
        
        # Test HTTP service response times
        http_services = ['api_gateway', 'asset_service', 'frontend']
        
        for service_name in http_services:
            service_config = self.services.get(service_name)
            if service_config and service_config.protocol == 'http':
                try:
                    if service_config.health_endpoint:
                        url = f"http://{service_config.host}:{service_config.port}{service_config.health_endpoint}"
                    else:
                        url = f"http://{service_config.host}:{service_config.port}/"
                    
                    start_time = time.time()
                    async with self.session.get(url, timeout=10) as response:
                        response_time = time.time() - start_time
                        performance_results[f'{service_name}_response_time'] = response_time
                        logger.info(f"{service_name} response time: {response_time:.3f}s")
                        
                except Exception as e:
                    logger.warning(f"{service_name} performance test failed: {e}")
                    performance_results[f'{service_name}_response_time'] = None
        
        # Analyze performance
        slow_services = []
        for metric, value in performance_results.items():
            if value is not None:
                if 'query_time' in metric and value > 1.0:
                    slow_services.append(f"{metric}: {value:.3f}s")
                elif 'ping_time' in metric and value > 0.1:
                    slow_services.append(f"{metric}: {value:.3f}s")
                elif 'response_time' in metric and value > 2.0:
                    slow_services.append(f"{metric}: {value:.3f}s")
        
        if slow_services:
            logger.warning(f"Services with slow performance: {slow_services}")
            return False, performance_results
        
        logger.info("✓ Service performance tests passed")
        return True, performance_results
    
    # =========================================================================
    # RESOURCE UTILIZATION TESTS
    # =========================================================================
    
    async def test_resource_utilization(self):
        """Test system resource utilization"""
        logger.info("Testing resource utilization...")
        
        try:
            # Get Docker container resource usage
            result = subprocess.run(
                ['docker', 'stats', '--no-stream', '--format', 
                 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}'],
                capture_output=True, text=True, timeout=15
            )
            
            if result.returncode != 0:
                raise Exception(f"Docker stats command failed: {result.stderr}")
            
            stats_output = result.stdout
            logger.info("Docker container resource utilization:")
            logger.info(stats_output)
            
            # Parse resource usage
            resource_data = {}
            for line in stats_output.split('\n')[1:]:  # Skip header
                if line.strip():
                    parts = line.split('\t')
                    if len(parts) >= 4:
                        container_name = parts[0].strip()
                        cpu_percent = parts[1].strip()
                        mem_usage = parts[2].strip()
                        
                        resource_data[container_name] = {
                            'cpu_percent': cpu_percent,
                            'memory_usage': mem_usage
                        }
            
            # Check for high resource usage
            high_usage_containers = []
            for container, usage in resource_data.items():
                cpu_str = usage['cpu_percent'].replace('%', '')
                try:
                    cpu_value = float(cpu_str)
                    if cpu_value > 80.0:  # High CPU usage threshold
                        high_usage_containers.append(f"{container}: {cpu_str}% CPU")
                except ValueError:
                    pass  # Skip if unable to parse CPU percentage
            
            if high_usage_containers:
                logger.warning(f"Containers with high resource usage: {high_usage_containers}")
                return False, resource_data
            
            logger.info("✓ Resource utilization within acceptable limits")
            return True, resource_data
            
        except Exception as e:
            logger.error(f"Resource utilization test failed: {e}")
            return False, {'error': str(e)}
    
    # =========================================================================
    # MAIN TEST RUNNER
    # =========================================================================
    
    async def run_all_tests(self):
        """Run all infrastructure service tests"""
        logger.info("=" * 70)
        logger.info("STARTING DIGITAL TWIN PLATFORM INFRASTRUCTURE TESTS")
        logger.info("=" * 70)
        
        test_results = {}
        
        try:
            await self.setup_session()
            
            # Run tests in logical order
            tests = [
                ("Docker Container Status", self.test_docker_container_status),
                ("Port Connectivity", self.test_all_port_connectivity),
                ("PostgreSQL Connection", self.test_postgresql_connection),
                ("Redis Connection", self.test_redis_connection),
                ("HTTP Service Health", self.test_all_http_services),
                ("Kafka Connectivity", self.test_kafka_connectivity),
                ("NiFi API", self.test_nifi_api),
                ("Service Integration", self.test_service_integration),
                ("Service Performance", self.test_service_performance),
                ("Resource Utilization", self.test_resource_utilization)
            ]
            
            for test_name, test_func in tests:
                try:
                    logger.info(f"\n--- Running {test_name} Tests ---")
                    result = await test_func()
                    
                    if isinstance(result, tuple):
                        success, details = result
                        test_results[test_name] = {
                            'status': 'PASSED' if success else 'FAILED',
                            'details': details
                        }
                    else:
                        test_results[test_name] = {
                            'status': 'PASSED' if result else 'FAILED',
                            'details': None
                        }
                        
                except Exception as e:
                    logger.error(f"{test_name} test failed: {e}")
                    test_results[test_name] = {
                        'status': f'FAILED: {str(e)}',
                        'details': None
                    }
        
        except Exception as e:
            logger.error(f"Test suite setup failed: {e}")
            return False
        
        finally:
            await self.cleanup_session()
        
        # Print results summary
        logger.info("\n" + "=" * 70)
        logger.info("INFRASTRUCTURE TEST RESULTS SUMMARY")
        logger.info("=" * 70)
        
        passed_count = 0
        total_count = len(test_results)
        
        for test_name, result in test_results.items():
            status = result['status']
            status_symbol = "✓" if status == "PASSED" else "✗"
            logger.info(f"{status_symbol} {test_name}: {status}")
            
            # Log additional details for failed tests
            if status != "PASSED" and result['details']:
                if isinstance(result['details'], dict):
                    for key, value in result['details'].items():
                        if not value:
                            logger.info(f"    - {key}: FAILED")
                elif isinstance(result['details'], list):
                    for item in result['details']:
                        logger.info(f"    - {item}")
            
            if status == "PASSED":
                passed_count += 1
        
        logger.info("=" * 70)
        logger.info(f"TOTAL: {passed_count}/{total_count} test categories passed")
        
        # Service-specific summary
        logger.info("\nSERVICE STATUS SUMMARY:")
        logger.info("-" * 40)
        
        for service_name, config in self.services.items():
            service_status = "✓ READY" if passed_count == total_count else "⚠ CHECK REQUIRED"
            logger.info(f"{service_status} {config.name} ({config.host}:{config.port})")
        
        if passed_count == total_count:
            logger.info("\n🎉 ALL INFRASTRUCTURE TESTS PASSED!")
            logger.info("🚀 DIGITAL TWIN PLATFORM IS READY FOR ADNOC DEPLOYMENT!")
            return True
        else:
            logger.error("\n❌ SOME INFRASTRUCTURE TESTS FAILED!")
            logger.error("🔧 PLEASE ADDRESS ISSUES BEFORE ADNOC DEPLOYMENT")
            return False

async def main():
    """Main test runner"""
    test_suite = InfrastructureServiceTests()
    success = await test_suite.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    import sys
    exit_code = asyncio.run(main())
    sys.exit(exit_code)