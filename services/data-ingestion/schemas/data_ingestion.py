from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime

# Data Source Schemas
class DataSourceBase(BaseModel):
    source_name: str
    description: Optional[str] = None
    source_type: str  # historian_database, opc_ua, modbus, rest_api, mqtt, file
    connection_config: Dict[str, Any]
    enabled: bool = True
    polling_interval_seconds: int = 60
    data_mapping: Optional[Dict[str, Any]] = None

class DataSourceCreate(DataSourceBase):
    created_by: Optional[str] = None

class DataSourceUpdate(BaseModel):
    source_name: Optional[str] = None
    description: Optional[str] = None
    source_type: Optional[str] = None
    connection_config: Optional[Dict[str, Any]] = None
    enabled: Optional[bool] = None
    polling_interval_seconds: Optional[int] = None
    data_mapping: Optional[Dict[str, Any]] = None
    updated_by: Optional[str] = None

class DataSourceResponse(DataSourceBase):
    source_id: int
    nifi_processor_id: Optional[str] = None
    last_successful_connection: Optional[datetime] = None
    last_error: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None
    updated_by: Optional[str] = None
    
    class Config:
        from_attributes = True

# Ingestion Job Schemas
class IngestionJobBase(BaseModel):
    job_name: str
    source_id: int
    job_type: str  # scheduled, real_time, one_time, batch
    schedule_config: Optional[Dict[str, Any]] = None
    data_filters: Optional[Dict[str, Any]] = None
    transformation_rules: Optional[Dict[str, Any]] = None

class IngestionJobCreate(IngestionJobBase):
    created_by: Optional[str] = None

class IngestionJobUpdate(BaseModel):
    job_name: Optional[str] = None
    job_type: Optional[str] = None
    schedule_config: Optional[Dict[str, Any]] = None
    data_filters: Optional[Dict[str, Any]] = None
    transformation_rules: Optional[Dict[str, Any]] = None
    status: Optional[str] = None

class IngestionJobResponse(IngestionJobBase):
    job_id: int
    status: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    records_processed: int
    records_failed: int
    last_error: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None
    
    class Config:
        from_attributes = True

# Time Series Data Schemas
class TimeSeriesDataBase(BaseModel):
    asset_id: str
    metric_name: str
    value: str
    unit: Optional[str] = None
    quality: Optional[str] = "good"
    timestamp: datetime
    source_timestamp: Optional[datetime] = None
    tags: Optional[Dict[str, Any]] = None

class TimeSeriesDataCreate(TimeSeriesDataBase):
    source_id: Optional[int] = None

class TimeSeriesDataResponse(TimeSeriesDataBase):
    id: int
    source_id: Optional[int] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Data Validation Rule Schemas
class DataValidationRuleBase(BaseModel):
    rule_name: str
    asset_id: Optional[str] = None
    metric_name: Optional[str] = None
    rule_type: str  # range, format, completeness, consistency
    validation_config: Dict[str, Any]
    enabled: bool = True

class DataValidationRuleCreate(DataValidationRuleBase):
    created_by: Optional[str] = None

class DataValidationRuleResponse(DataValidationRuleBase):
    rule_id: int
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None
    
    class Config:
        from_attributes = True

# Connection Test Schemas
class ConnectionTestRequest(BaseModel):
    source_type: str
    connection_config: Dict[str, Any]

class ConnectionTestResponse(BaseModel):
    success: bool
    message: str
    response_time_ms: Optional[int] = None
    details: Optional[Dict[str, Any]] = None
    timestamp: datetime

# Data Quality Schemas
class DataQualityMetricsResponse(BaseModel):
    metric_id: int
    asset_id: Optional[str] = None
    metric_name: Optional[str] = None
    source_id: Optional[int] = None
    time_period: datetime
    total_records: int
    valid_records: int
    invalid_records: int
    missing_records: int
    duplicate_records: int
    completeness_percentage: Optional[int] = None
    accuracy_score: Optional[int] = None
    timeliness_score: Optional[int] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Ingestion Statistics Schema
class IngestionStatsResponse(BaseModel):
    total_data_sources: int
    active_data_sources: int
    recent_data_points_1h: int
    running_jobs: int
    ingestion_rate_per_hour: int
    timestamp: datetime

# Batch Ingestion Schema
class BatchIngestionRequest(BaseModel):
    data_points: List[TimeSeriesDataCreate]
    batch_metadata: Optional[Dict[str, Any]] = None

class BatchIngestionResponse(BaseModel):
    message: str
    total_submitted: int
    successful: int
    failed: int
    batch_id: Optional[str] = None
    timestamp: datetime

# NiFi Processor Configuration Schema
class NiFiProcessorConfig(BaseModel):
    name: str
    type: str
    properties: Dict[str, Any]
    scheduling_strategy: Optional[str] = "TIMER_DRIVEN"
    scheduling_period: Optional[str] = "30 sec"

class NiFiProcessorResponse(BaseModel):
    processor_id: str
    name: str
    type: str
    state: str
    run_status: str
    properties: Dict[str, Any]
    
# Real-time Data Streaming Schema
class StreamingDataPoint(BaseModel):
    asset_id: str
    metric_name: str
    value: Any
    unit: Optional[str] = None
    quality: Optional[str] = "good"
    timestamp: Optional[datetime] = None
    source: Optional[str] = None
    
class StreamingBatch(BaseModel):
    data_points: List[StreamingDataPoint]
    batch_timestamp: datetime
    source_info: Optional[Dict[str, Any]] = None