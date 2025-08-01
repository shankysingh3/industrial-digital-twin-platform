# Apache NiFi & Kafka Integration Documentation

## 🌊 Data Flow Architecture Overview

The Digital Twin Platform uses **Apache NiFi** for data integration and **Apache Kafka** for real-time message streaming. This combination provides robust, scalable data ingestion capabilities essential for industrial IoT applications.

**NiFi Port**: 9090  
**Kafka Port**: 9092  
**Technology**: Apache NiFi 1.23.2 + Confluent Kafka 7.4.0

## 🏗️ Architecture Components

### **Data Flow Pipeline**
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   External  │    │   Apache    │    │   Apache    │    │   Digital   │
│   Data      │───►│   NiFi      │───►│   Kafka     │───►│   Twin      │
│   Sources   │    │   ETL       │    │   Streaming │    │   Platform  │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
      │                    │                    │                    │
      ▼                    ▼                    ▼                    ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│• SCADA      │    │• Data       │    │• Topics     │    │• TimescaleDB│
│• MQTT       │    │  Validation │    │• Partitions │    │• WebSocket  │
│• OPC-UA     │    │• Transform  │    │• Replication│    │• Analytics  │
│• REST APIs  │    │• Route      │    │• Retention  │    │• Alerts     │
│• CSV Files  │    │• Enrich     │    │• Consumers  │    │• ML Models  │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

## 🔧 Apache NiFi Configuration

### **Container Setup** (docker-compose.yml)
```yaml
nifi:
  image: apache/nifi:1.23.2
  container_name: dt_nifi
  ports:
    - "9090:8080"
  environment:
    NIFI_WEB_HTTP_PORT: 8080
    NIFI_CLUSTER_IS_NODE: 'false'
    NIFI_ZK_CONNECT_STRING: zookeeper:2181
    SINGLE_USER_CREDENTIALS_USERNAME: admin
    SINGLE_USER_CREDENTIALS_PASSWORD: ctsBtRBKHRAx69EqUghvvgEvjnaLjFEB
  volumes:
    - nifi_data:/opt/nifi/nifi-current/flowfile_repository
    - nifi_database_repository:/opt/nifi/nifi-current/database_repository
    - nifi_content_repository:/opt/nifi/nifi-current/content_repository
    - nifi_provenance_repository:/opt/nifi/nifi-current/provenance_repository
```

### **NiFi Web Interface Access**
- **URL**: http://localhost:9090/nifi
- **Username**: admin
- **Password**: ctsBtRBKHRAx69EqUghvvgEvjnaLjFEB

### **Core NiFi Processors for IoT Data**

#### **1. Data Ingestion Processors**
```
GetHTTP / InvokeHTTP
├── Purpose: REST API data collection
├── Configuration: URL, HTTP method, headers
└── Output: FlowFile with API response

ListenTCP / ListenUDP
├── Purpose: Network protocol data ingestion  
├── Configuration: Port, buffer size
└── Output: FlowFile per message

GetSFTP / GetFTP
├── Purpose: File-based data ingestion
├── Configuration: Remote directory, credentials
└── Output: FlowFile per file

ConsumeKafka
├── Purpose: Kafka topic consumption
├── Configuration: Topics, consumer group
└── Output: FlowFile per message
```

#### **2. Data Transformation Processors**
```
JoltTransformJSON
├── Purpose: JSON structure transformation
├── Configuration: Jolt specification
└── Output: Transformed JSON structure

ConvertRecord
├── Purpose: Data format conversion
├── Configuration: Reader/Writer services
└── Output: Converted data format

ValidateRecord
├── Purpose: Data quality validation
├── Configuration: Validation rules
└── Output: Valid/Invalid data routing

EvaluateJsonPath
├── Purpose: JSON data extraction
├── Configuration: JSONPath expressions
└── Output: Extracted values as attributes
```

#### **3. Data Routing Processors**
```
RouteOnAttribute
├── Purpose: Conditional data routing
├── Configuration: Routing expressions
└── Output: Multiple relationship paths

DistributeLoad
├── Purpose: Load balancing
├── Configuration: Distribution strategy
└── Output: Balanced data flow

RouteOnContent
├── Purpose: Content-based routing
├── Configuration: Content matching rules
└── Output: Routed based on content
```

### **Oil & Gas Industry NiFi Flow Templates**

#### **SCADA Data Integration Flow**
```xml
<!-- Example NiFi Template for SCADA Integration -->
<template>
  <name>SCADA_Oil_Gas_Integration</name>
  <description>Template for oil and gas SCADA data integration</description>
  <processors>
    <!-- Data Ingestion -->
    <processor type="InvokeHTTP">
      <name>Get_SCADA_Data</name>
      <properties>
        <property name="HTTP Method" value="GET"/>
        <property name="Remote URL" value="${scada.endpoint.url}"/>
        <property name="Connection Timeout" value="30 sec"/>
      </properties>
    </processor>
    
    <!-- Data Validation -->
    <processor type="ValidateRecord">
      <name>Validate_Sensor_Data</name>
      <properties>
        <property name="Record Reader" value="JsonTreeReader"/>
        <property name="Record Writer" value="JsonRecordSetWriter"/>
        <property name="Schema Access Strategy" value="Use 'Schema Name' Property"/>
        <property name="Schema Name" value="sensor-data-schema"/>
      </properties>
    </processor>
    
    <!-- Data Enrichment -->
    <processor type="EvaluateJsonPath">
      <name>Extract_Asset_Info</name>
      <properties>
        <property name="asset_id" value="$.asset.id"/>
        <property name="sensor_type" value="$.sensor.type"/>
        <property name="measurement_unit" value="$.measurement.unit"/>
      </properties>
    </processor>
    
    <!-- Data Publishing -->
    <processor type="PublishKafka">
      <name>Publish_To_Kafka</name>
      <properties>
        <property name="Kafka Brokers" value="kafka:29092"/>
        <property name="Topic Name" value="sensor-data"/>
        <property name="Delivery Guarantee" value="1"/>
      </properties>
    </processor>
  </processors>
</template>
```

#### **Emissions Monitoring Flow**
```xml
<template>
  <name>Emissions_Monitoring_Flow</name>
  <description>Real-time emissions data processing for ESG compliance</description>
  <processors>
    <!-- Multiple source ingestion -->
    <processor type="ListenTCP">
      <name>Listen_Emissions_Data</name>
      <properties>
        <property name="Port" value="9999"/>
        <property name="Max Size of Socket Buffer" value="1 MB"/>
      </properties>
    </processor>
    
    <!-- Data parsing and validation -->
    <processor type="JoltTransformJSON">
      <name>Transform_Emissions_Format</name>
      <properties>
        <property name="Jolt Specification">
        [
          {
            "operation": "shift",
            "spec": {
              "timestamp": "data.timestamp",
              "asset_id": "data.asset_id",
              "co2_emissions": "data.metrics.co2",
              "ch4_emissions": "data.metrics.ch4",
              "nox_emissions": "data.metrics.nox"
            }
          }
        ]
        </property>
      </properties>
    </processor>
    
    <!-- Threshold checking -->
    <processor type="RouteOnAttribute">
      <name>Route_Based_On_Thresholds</name>
      <properties>
        <property name="high_emissions" value="${co2_emissions:gt(150)}"/>
        <property name="normal_emissions" value="${co2_emissions:le(150)}"/>
      </properties>
    </processor>
  </processors>
</template>
```

## ⚡ Apache Kafka Configuration

### **Container Setup** (docker-compose.yml)
```yaml
zookeeper:
  image: confluentinc/cp-zookeeper:7.4.0
  environment:
    ZOOKEEPER_CLIENT_PORT: 2181
    ZOOKEEPER_TICK_TIME: 2000

kafka:
  image: confluentinc/cp-kafka:7.4.0
  depends_on:
    - zookeeper
  ports:
    - "9092:9092"
  environment:
    KAFKA_BROKER_ID: 1
    KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
    KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092,PLAINTEXT_INTERNAL://kafka:29092
    KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: PLAINTEXT:PLAINTEXT,PLAINTEXT_INTERNAL:PLAINTEXT
    KAFKA_INTER_BROKER_LISTENER_NAME: PLAINTEXT_INTERNAL
    KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
    KAFKA_AUTO_CREATE_TOPICS_ENABLE: 'true'
```

### **Kafka Topics for Digital Twin Platform**

#### **Production Topics**
```bash
# Sensor data streams
sensor-data                    # Raw sensor measurements
processed-sensor-data          # Validated and enriched sensor data
asset-telemetry               # Asset performance metrics

# Operational data
production-data               # Production rates and yields
emissions-data                # Environmental emissions data
water-quality-data            # Water quality measurements
energy-consumption-data       # Energy usage metrics

# Alert and event streams
alerts                        # System alerts and warnings
maintenance-events            # Maintenance scheduling and completion
operator-actions              # User actions and commands

# Configuration changes
asset-updates                 # Asset configuration changes
hierarchy-changes             # Asset hierarchy modifications
rule-updates                  # Alert rule modifications
```

#### **Topic Configuration Examples**
```bash
# Create topics with specific configurations
kafka-topics --create --topic sensor-data \
  --bootstrap-server kafka:29092 \
  --partitions 6 \
  --replication-factor 1 \
  --config retention.ms=604800000 \
  --config cleanup.policy=delete

kafka-topics --create --topic emissions-data \
  --bootstrap-server kafka:29092 \
  --partitions 3 \
  --replication-factor 1 \
  --config retention.ms=2592000000 \
  --config cleanup.policy=delete

kafka-topics --create --topic alerts \
  --bootstrap-server kafka:29092 \
  --partitions 1 \
  --replication-factor 1 \
  --config retention.ms=86400000 \
  --config cleanup.policy=delete
```

## 🔗 NiFi-Kafka Integration

### **NiFi REST API Client** (data-ingestion service)
```python
# core/nifi_client.py
import aiohttp
import asyncio
import json
from typing import Dict, List, Any, Optional

class NiFiClient:
    """Client for interacting with Apache NiFi REST API"""
    
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip('/')
        self.session = None
        self._auth_token = None
    
    async def get_process_groups(self) -> Dict[str, Any]:
        """Get all process groups"""
        async with self._get_session() as session:
            async with session.get(f"{self.base_url}/process-groups/root") as response:
                if response.status == 200:
                    return await response.json()
                else:
                    raise Exception(f"Failed to get process groups: {response.status}")
    
    async def create_processor(self, process_group_id: str, processor_config: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new processor"""
        async with self._get_session() as session:
            url = f"{self.base_url}/process-groups/{process_group_id}/processors"
            async with session.post(url, json=processor_config) as response:
                if response.status == 201:
                    return await response.json()
                else:
                    raise Exception(f"Failed to create processor: {response.status}")
    
    async def start_processor(self, processor_id: str) -> bool:
        """Start a processor"""
        processor_entity = {
            "revision": {"version": 0},
            "component": {
                "id": processor_id,
                "state": "RUNNING"
            }
        }
        
        async with self._get_session() as session:
            url = f"{self.base_url}/processors/{processor_id}"
            async with session.put(url, json=processor_entity) as response:
                return response.status == 200
    
    async def upload_template(self, template_file: bytes) -> str:
        """Upload a NiFi template"""
        async with self._get_session() as session:
            data = aiohttp.FormData()
            data.add_field('template', template_file, filename='template.xml', content_type='application/xml')
            
            async with session.post(f"{self.base_url}/process-groups/root/templates/upload", data=data) as response:
                if response.status == 201:
                    result = await response.json()
                    return result['template']['id']
                else:
                    raise Exception(f"Failed to upload template: {response.status}")
    
    async def instantiate_template(self, template_id: str, process_group_id: str) -> Dict[str, Any]:
        """Instantiate a template"""
        instantiate_request = {
            "originX": 100.0,
            "originY": 100.0,
            "templateId": template_id,
            "disconnectedNodeAcknowledged": False
        }
        
        async with self._get_session() as session:
            url = f"{self.base_url}/process-groups/{process_group_id}/template-instance"
            async with session.post(url, json=instantiate_request) as response:
                if response.status == 201:
                    return await response.json()
                else:
                    raise Exception(f"Failed to instantiate template: {response.status}")
```

### **Kafka Producer Integration**
```python
# core/kafka_producer.py
from aiokafka import AIOKafkaProducer
import json
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class KafkaProducerManager:
    """Manages Kafka message production"""
    
    def __init__(self, bootstrap_servers: str):
        self.bootstrap_servers = bootstrap_servers
        self.producer = None
    
    async def start(self):
        """Initialize Kafka producer"""
        self.producer = AIOKafkaProducer(
            bootstrap_servers=self.bootstrap_servers,
            value_serializer=lambda x: json.dumps(x).encode('utf-8'),
            key_serializer=lambda x: x.encode('utf-8') if x else None,
            compression_type="gzip",
            max_batch_size=32768,
            linger_ms=10
        )
        await self.producer.start()
        logger.info("Kafka producer started")
    
    async def stop(self):
        """Stop Kafka producer"""
        if self.producer:
            await self.producer.stop()
            logger.info("Kafka producer stopped")
    
    async def send_sensor_data(self, sensor_data: Dict[str, Any]) -> bool:
        """Send sensor data to Kafka topic"""
        try:
            # Determine topic based on data type
            topic = self._get_topic_for_data(sensor_data)
            
            # Create message key from asset_id for partitioning
            key = sensor_data.get('asset_id', 'unknown')
            
            # Add metadata
            message = {
                "data": sensor_data,
                "metadata": {
                    "timestamp": sensor_data.get('timestamp'),
                    "source": "nifi",
                    "version": "1.0"
                }
            }
            
            # Send to Kafka
            await self.producer.send(topic, value=message, key=key)
            logger.debug(f"Sent message to topic {topic}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send sensor data to Kafka: {e}")
            return False
    
    def _get_topic_for_data(self, data: Dict[str, Any]) -> str:
        """Determine appropriate Kafka topic based on data content"""
        metric_type = data.get('metric_type', '').lower()
        
        if metric_type in ['co2', 'ch4', 'nox', 'sox']:
            return 'emissions-data'
        elif metric_type in ['ph', 'tds', 'turbidity']:
            return 'water-quality-data'
        elif metric_type in ['power', 'energy', 'consumption']:
            return 'energy-consumption-data'
        elif metric_type in ['production', 'yield', 'throughput']:
            return 'production-data'
        else:
            return 'sensor-data'
```

## 🎛️ Current UI Integration Status

### **Existing NiFi Integration** (Data Sources Page)
```typescript
// Frontend: pages/DataSources.tsx
const DataSources: React.FC = () => {
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [nifiStatus, setNifiStatus] = useState<'connected' | 'disconnected' | 'connecting'>('disconnected');

  // Test NiFi connection
  const testNiFiConnection = async () => {
    try {
      setNifiStatus('connecting');
      const response = await fetch('/api/v1/data-sources/nifi/status');
      const status = await response.json();
      setNifiStatus(status.connected ? 'connected' : 'disconnected');
    } catch (error) {
      setNifiStatus('disconnected');
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4">Data Sources</Typography>
      
      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h6">Apache NiFi Integration</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 2 }}>
            <Chip 
              label={nifiStatus} 
              color={nifiStatus === 'connected' ? 'success' : 'error'}
            />
            <Button onClick={testNiFiConnection}>Test Connection</Button>
            <Button href="http://localhost:9090/nifi" target="_blank">
              Open NiFi UI
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};
```

### **Current Backend Integration** (data-ingestion service)
```python
# API endpoint for NiFi integration
@router.get("/nifi/status")
async def get_nifi_status():
    """Get NiFi connection status"""
    try:
        nifi_client = NiFiClient(settings.NIFI_API_URL)
        process_groups = await nifi_client.get_process_groups()
        return {
            "connected": True,
            "version": process_groups.get("version", "unknown"),
            "process_groups_count": len(process_groups.get("processGroups", []))
        }
    except Exception as e:
        return {
            "connected": False,
            "error": str(e)
        }

@router.post("/nifi/upload-template")
async def upload_nifi_template(file: UploadFile = File(...)):
    """Upload NiFi template"""
    try:
        nifi_client = NiFiClient(settings.NIFI_API_URL)
        template_content = await file.read()
        template_id = await nifi_client.upload_template(template_content)
        return {"template_id": template_id, "status": "uploaded"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload template: {str(e)}")
```

## 🎯 **ANSWER TO YOUR QUESTION: UI Configurability**

### **Can we create configurable elements from UI itself for NiFi and Kafka?**

**YES! Absolutely possible and highly recommended.** Here's the roadmap:

### **Phase 1: Basic Configuration UI** ✅ (Partially Implemented)
- ✅ NiFi connection status monitoring
- ✅ Template upload functionality
- ✅ Basic Kafka topic listing
- 🔄 **Missing**: Visual flow designer, topic management

### **Phase 2: Advanced UI Configuration** 🎯 (Recommended Next Steps)

#### **A. NiFi Flow Designer UI**
```typescript
// Proposed component: components/NiFiFlowDesigner.tsx
const NiFiFlowDesigner: React.FC = () => {
  const [processors, setProcessors] = useState<ProcessorConfig[]>([]);
  const [connections, setConnections] = useState<ConnectionConfig[]>([]);
  
  // Visual flow designer using react-flow or similar
  return (
    <Box sx={{ height: 600 }}>
      <FlowCanvas 
        processors={processors}
        connections={connections}
        onProcessorAdd={handleProcessorAdd}
        onConnectionCreate={handleConnectionCreate}
      />
      
      <ProcessorPalette 
        availableProcessors={[
          'InvokeHTTP', 'PublishKafka', 'JoltTransformJSON',
          'ValidateRecord', 'RouteOnAttribute'
        ]}
      />
    </Box>
  );
};
```

#### **B. Kafka Topic Manager UI**
```typescript
// Proposed component: components/KafkaTopicManager.tsx
const KafkaTopicManager: React.FC = () => {
  const [topics, setTopics] = useState<KafkaTopic[]>([]);
  
  const createTopic = async (topicConfig: TopicConfig) => {
    await fetch('/api/v1/kafka/topics', {
      method: 'POST',
      body: JSON.stringify(topicConfig)
    });
    loadTopics();
  };
  
  return (
    <Box>
      <DataGrid 
        rows={topics}
        columns={[
          { field: 'name', headerName: 'Topic Name' },
          { field: 'partitions', headerName: 'Partitions' },
          { field: 'replication', headerName: 'Replication Factor' },
          { field: 'retention', headerName: 'Retention (ms)' }
        ]}
      />
      
      <Button onClick={() => setCreateDialogOpen(true)}>
        Create New Topic
      </Button>
    </Box>
  );
};
```

#### **C. Data Pipeline Configuration**
```typescript
// Proposed component: components/DataPipelineConfig.tsx
const DataPipelineConfig: React.FC = () => {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  
  const createPipelineFromTemplate = async (template: PipelineTemplate) => {
    // 1. Create Kafka topics
    await createKafkaTopics(template.topics);
    
    // 2. Deploy NiFi flow
    await deployNiFiFlow(template.nifiFlow);
    
    // 3. Configure data validation rules
    await configureValidationRules(template.validationRules);
  };
  
  return (
    <Stepper activeStep={currentStep}>
      <Step>
        <StepLabel>Select Data Source</StepLabel>
        <StepContent>
          <DataSourceSelector />
        </StepContent>
      </Step>
      
      <Step>
        <StepLabel>Configure Processing</StepLabel>
        <StepContent>
          <ProcessingStepsConfig />
        </StepContent>
      </Step>
      
      <Step>
        <StepLabel>Set Destination</StepLabel>
        <StepContent>
          <DestinationConfig />
        </StepContent>
      </Step>
    </Stepper>
  );
};
```

### **Backend APIs for UI Configuration**

#### **NiFi Management API**
```python
# Proposed API endpoints
@router.post("/nifi/flows")
async def create_nifi_flow(flow_config: NiFiFlowConfig):
    """Create NiFi flow from UI configuration"""
    
@router.get("/nifi/processor-types")
async def get_available_processors():
    """Get list of available NiFi processors"""
    
@router.post("/nifi/flows/{flow_id}/start")
async def start_nifi_flow(flow_id: str):
    """Start a NiFi flow"""
```

#### **Kafka Management API**
```python
@router.post("/kafka/topics")
async def create_kafka_topic(topic_config: KafkaTopicConfig):
    """Create Kafka topic with specified configuration"""
    
@router.get("/kafka/topics")
async def list_kafka_topics():
    """List all Kafka topics with details"""
    
@router.delete("/kafka/topics/{topic_name}")
async def delete_kafka_topic(topic_name: str):
    """Delete a Kafka topic"""
```

### **Implementation Priority**

1. **High Priority** 🔥
   - Kafka topic management UI
   - NiFi template management
   - Data source connection testing

2. **Medium Priority** ⚡
   - Visual NiFi flow designer
   - Pipeline monitoring dashboard
   - Data validation rule configuration

3. **Low Priority** 📈
   - Advanced NiFi processor configuration
   - Custom processor development
   - Performance optimization tools

## 🚨 Troubleshooting Guide

### **1. NiFi Service Issues**

**Symptoms:**
- NiFi web UI not accessible
- Processor startup failures
- Memory issues

**Debug Steps:**
```bash
# Check NiFi logs
docker-compose logs nifi

# Check NiFi status
curl http://localhost:9090/nifi-api/system-diagnostics

# Check memory usage
docker stats dt_nifi

# Restart NiFi service
docker-compose restart nifi
```

### **2. Kafka Connection Issues**

**Symptoms:**
- Producers can't connect
- Consumer lag increasing
- Topic creation failures

**Debug Steps:**
```bash
# Check Kafka logs
docker-compose logs kafka

# List topics
docker exec dt_kafka kafka-topics --list --bootstrap-server localhost:9092

# Check consumer groups
docker exec dt_kafka kafka-consumer-groups --list --bootstrap-server localhost:9092

# Test producer/consumer
docker exec dt_kafka kafka-console-producer --topic test-topic --bootstrap-server localhost:9092
docker exec dt_kafka kafka-console-consumer --topic test-topic --from-beginning --bootstrap-server localhost:9092
```

### **3. Data Flow Issues**

**Symptoms:**
- Data not flowing from NiFi to Kafka
- Processing delays
- Data format errors

**Debug Steps:**
```bash
# Check NiFi processor status in UI
# Monitor Kafka topic messages
# Validate data format in NiFi
# Check processor relationships and connections
```

---

**NiFi Version**: 1.23.2  
**Kafka Version**: 7.4.0 (Confluent)  
**Zookeeper Version**: 7.4.0  
**UI Configurability**: Ready for implementation  
**Last Updated**: January 2025