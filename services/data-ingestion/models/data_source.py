from sqlalchemy import Column, String, Text, DateTime, JSON, Integer, Boolean
from sqlalchemy.sql import func
from core.database import Base
from datetime import datetime

class DataSource(Base):
    __tablename__ = "data_sources"
    
    source_id = Column(Integer, primary_key=True, autoincrement=True)
    source_name = Column(String(255), nullable=False)
    description = Column(Text)
    source_type = Column(String(50), nullable=False)  # historian_database, opc_ua, modbus, rest_api, mqtt, file
    connection_config = Column(JSON, nullable=False)  # Connection parameters specific to source type
    enabled = Column(Boolean, default=True)
    polling_interval_seconds = Column(Integer, default=60)
    data_mapping = Column(JSON)  # Maps source fields to standardized field names
    nifi_processor_id = Column(String(100))  # Associated NiFi processor ID
    last_successful_connection = Column(DateTime)
    last_error = Column(Text)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    created_by = Column(String(50))
    updated_by = Column(String(50))

class DataIngestionJob(Base):
    __tablename__ = "data_ingestion_jobs"
    
    job_id = Column(Integer, primary_key=True, autoincrement=True)
    job_name = Column(String(255), nullable=False)
    source_id = Column(Integer, nullable=False)  # Reference to data_sources
    job_type = Column(String(50), nullable=False)  # scheduled, real_time, one_time, batch
    schedule_config = Column(JSON)  # Cron expression or interval configuration
    data_filters = Column(JSON)  # Filters to apply to incoming data
    transformation_rules = Column(JSON)  # Data transformation rules
    status = Column(String(50), default="Pending")  # Pending, Running, Completed, Failed, Stopped
    started_at = Column(DateTime)
    completed_at = Column(DateTime)
    records_processed = Column(Integer, default=0)
    records_failed = Column(Integer, default=0)
    last_error = Column(Text)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    created_by = Column(String(50))

class TimeSeriesData(Base):
    __tablename__ = "time_series_data"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    asset_id = Column(String(50), nullable=False)
    metric_name = Column(String(100), nullable=False)
    value = Column(String(255), nullable=False)  # Store as string to handle different data types
    unit = Column(String(50))
    quality = Column(String(50))  # good, bad, uncertain
    timestamp = Column(DateTime, nullable=False)
    source_id = Column(Integer)  # Reference to data_sources
    source_timestamp = Column(DateTime)  # Original timestamp from source
    tags = Column(JSON)  # Additional metadata tags
    created_at = Column(DateTime, default=func.now())

class DataValidationRule(Base):
    __tablename__ = "data_validation_rules"
    
    rule_id = Column(Integer, primary_key=True, autoincrement=True)
    rule_name = Column(String(255), nullable=False)
    asset_id = Column(String(50))  # If null, applies to all assets
    metric_name = Column(String(100))  # If null, applies to all metrics
    rule_type = Column(String(50), nullable=False)  # range, format, completeness, consistency
    validation_config = Column(JSON, nullable=False)  # Rule-specific configuration
    enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    created_by = Column(String(50))

class DataQualityMetrics(Base):
    __tablename__ = "data_quality_metrics"
    
    metric_id = Column(Integer, primary_key=True, autoincrement=True)
    asset_id = Column(String(50))
    metric_name = Column(String(100))
    source_id = Column(Integer)
    time_period = Column(DateTime, nullable=False)  # Hour/day/week this metric covers
    total_records = Column(Integer, default=0)
    valid_records = Column(Integer, default=0)
    invalid_records = Column(Integer, default=0)
    missing_records = Column(Integer, default=0)
    duplicate_records = Column(Integer, default=0)
    completeness_percentage = Column(Integer)  # Calculated field
    accuracy_score = Column(Integer)  # 0-100 score
    timeliness_score = Column(Integer)  # 0-100 score based on ingestion delay
    created_at = Column(DateTime, default=func.now())

class IngestionLog(Base):
    __tablename__ = "ingestion_logs"
    
    log_id = Column(Integer, primary_key=True, autoincrement=True)
    source_id = Column(Integer, nullable=False)
    job_id = Column(Integer)
    log_level = Column(String(20), nullable=False)  # INFO, WARNING, ERROR, DEBUG
    message = Column(Text, nullable=False)
    details = Column(JSON)  # Additional structured log data
    timestamp = Column(DateTime, default=func.now())
    
class ConnectionStatus(Base):
    __tablename__ = "connection_status"
    
    status_id = Column(Integer, primary_key=True, autoincrement=True)
    source_id = Column(Integer, nullable=False)
    status = Column(String(50), nullable=False)  # connected, disconnected, error, testing
    response_time_ms = Column(Integer)
    error_message = Column(Text)
    last_successful_data = Column(DateTime)  # When data was last successfully retrieved
    consecutive_failures = Column(Integer, default=0)
    timestamp = Column(DateTime, default=func.now())