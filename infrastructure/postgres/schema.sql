-- Digital Twin Platform Database Schema
-- Based on requirements document with 24 tables for comprehensive asset management

-- Table 1: Assets - Core asset hierarchy and management
CREATE TABLE IF NOT EXISTS assets (
    asset_id VARCHAR(64) PRIMARY KEY,
    asset_name VARCHAR(128) NOT NULL,
    asset_type VARCHAR(32) NOT NULL,
    parent_asset_id VARCHAR(64) REFERENCES assets(asset_id),
    location VARCHAR(200),
    status VARCHAR(32) DEFAULT 'Active' CHECK (status IN ('Active', 'Offline', 'Maintenance', 'Decommissioned')),
    capacity NUMERIC,
    hierarchy_level INTEGER CHECK (hierarchy_level BETWEEN 1 AND 9),
    tag_number VARCHAR(64),
    criticality VARCHAR(16) DEFAULT 'Medium' CHECK (criticality IN ('Critical', 'High', 'Medium', 'Low')),
    system_code VARCHAR(16),
    field_name VARCHAR(64),
    equipment_subtype VARCHAR(32),
    manufacturer VARCHAR(64),
    model VARCHAR(64),
    serial_number VARCHAR(64),
    installation_date DATE,
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 2: Time Series Data - Core measurement data storage
CREATE TABLE IF NOT EXISTS time_series_data (
    ts_id BIGSERIAL PRIMARY KEY,
    metric_id VARCHAR(64) NOT NULL,
    source_id VARCHAR(64) NOT NULL,
    asset_id VARCHAR(64) NOT NULL REFERENCES assets(asset_id),
    line_item_id INTEGER,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    value NUMERIC NOT NULL,
    unit VARCHAR(32),
    data_source VARCHAR(64),
    context_data JSONB,
    status VARCHAR(32) DEFAULT 'NORMAL' CHECK (status IN ('NORMAL', 'threshold_exceeded', 'leak_detected', 'sensor_failure')),
    parameter_id VARCHAR(64),
    hierarchy_level INTEGER,
    quality_score NUMERIC CHECK (quality_score BETWEEN 0 AND 1),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 3: Data Sources - Configuration for data collection
CREATE TABLE IF NOT EXISTS data_sources (
    source_id SERIAL PRIMARY KEY,
    source_name VARCHAR(128) NOT NULL,
    source_type VARCHAR(32) NOT NULL CHECK (source_type IN ('API', 'IoT', 'CSV', 'Manual', 'OPC-UA', 'Modbus', 'PI_System', 'Wonderware', 'Other')),
    connection_details JSONB NOT NULL,
    protocol VARCHAR(32),
    host_address VARCHAR(255),
    port INTEGER,
    authentication JSONB,
    polling_interval INTEGER DEFAULT 60,
    timeout_seconds INTEGER DEFAULT 30,
    active BOOLEAN DEFAULT true,
    last_connection TIMESTAMP WITH TIME ZONE,
    connection_status VARCHAR(32) DEFAULT 'Unknown',
    error_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 4: Alerts - Alert management and tracking
CREATE TABLE IF NOT EXISTS alerts (
    alert_id SERIAL PRIMARY KEY,
    metric_id VARCHAR(64),
    asset_id VARCHAR(64) REFERENCES assets(asset_id),
    source_id VARCHAR(64),
    alert_type VARCHAR(32) NOT NULL CHECK (alert_type IN ('threshold_exceeded', 'missing_data', 'ghg_spike', 'leak_detected', 'maintenance_due', 'abatement_failure', 'permit_deadline', 'sensor_failure')),
    message TEXT NOT NULL,
    severity VARCHAR(16) NOT NULL CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
    alert_value NUMERIC,
    threshold_value NUMERIC,
    alert_category VARCHAR(32) CHECK (alert_category IN ('Compliance', 'Operational', 'Safety', 'Environmental')),
    escalation_level VARCHAR(32) CHECK (escalation_level IN ('Operations_Supervisor', 'Area_Manager', 'HSE_Manager', 'Plant_Manager')),
    auto_action VARCHAR(64),
    response_deadline TIMESTAMP WITH TIME ZONE,
    acknowledged_by VARCHAR(32),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    resolved_by VARCHAR(32),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT,
    parameter_id VARCHAR(64),
    hierarchy_level INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 5: Thresholds - Alert threshold configuration
CREATE TABLE IF NOT EXISTS thresholds (
    threshold_id SERIAL PRIMARY KEY,
    parameter_id VARCHAR(64) NOT NULL,
    asset_id VARCHAR(64) REFERENCES assets(asset_id),
    threshold_type VARCHAR(32) NOT NULL CHECK (threshold_type IN ('absolute', 'statistical', 'dynamic', 'rate_change')),
    alert_type VARCHAR(32) NOT NULL,
    low_alarm NUMERIC,
    low_warning NUMERIC,
    high_warning NUMERIC,
    high_alarm NUMERIC,
    deadband NUMERIC DEFAULT 0,
    time_delay INTEGER DEFAULT 0,
    enabled BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 1,
    conditions JSONB,
    statistical_window INTEGER,
    deviation_factor NUMERIC,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 6: Maintenance - Maintenance planning and execution
CREATE TABLE IF NOT EXISTS maintenance (
    maintenance_id SERIAL PRIMARY KEY,
    asset_id VARCHAR(64) NOT NULL REFERENCES assets(asset_id),
    maintenance_type VARCHAR(32) NOT NULL CHECK (maintenance_type IN ('PM', 'PdM', 'CM', 'Emergency')),
    work_order_number VARCHAR(64) UNIQUE,
    scheduled_date TIMESTAMP WITH TIME ZONE,
    actual_start_date TIMESTAMP WITH TIME ZONE,
    actual_end_date TIMESTAMP WITH TIME ZONE,
    maintenance_status VARCHAR(32) DEFAULT 'Scheduled' CHECK (maintenance_status IN ('Scheduled', 'In_Progress', 'Completed', 'Cancelled', 'Overdue')),
    work_description TEXT NOT NULL,
    technician_id VARCHAR(32),
    supervisor_id VARCHAR(32),
    cost NUMERIC DEFAULT 0,
    parts_used JSONB,
    findings TEXT,
    recommendations TEXT,
    next_due_date TIMESTAMP WITH TIME ZONE,
    priority VARCHAR(16) DEFAULT 'Medium' CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
    safety_requirements TEXT,
    tools_required JSONB,
    estimated_duration INTEGER,
    actual_duration INTEGER,
    compliance_checked BOOLEAN DEFAULT false,
    approval_required BOOLEAN DEFAULT false,
    approved_by VARCHAR(32),
    approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 7: Parts - Inventory and parts management
CREATE TABLE IF NOT EXISTS parts (
    part_id SERIAL PRIMARY KEY,
    asset_id VARCHAR(64) REFERENCES assets(asset_id),
    part_number VARCHAR(64) NOT NULL,
    part_name VARCHAR(128) NOT NULL,
    part_type VARCHAR(32) CHECK (part_type IN ('Consumable', 'Repairable', 'Capital')),
    manufacturer VARCHAR(64),
    supplier VARCHAR(64),
    current_stock INTEGER DEFAULT 0,
    minimum_stock INTEGER DEFAULT 0,
    maximum_stock INTEGER,
    reorder_point INTEGER,
    unit_cost NUMERIC DEFAULT 0,
    lead_time_days INTEGER DEFAULT 0,
    storage_location VARCHAR(64),
    specifications JSONB,
    substitutes JSONB,
    last_ordered_date DATE,
    last_received_date DATE,
    part_category VARCHAR(32),
    hazardous BOOLEAN DEFAULT false,
    shelf_life_months INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 8: Data Collection Schedules - Automated data collection configuration
CREATE TABLE IF NOT EXISTS data_collection_schedules (
    schedule_id SERIAL PRIMARY KEY,
    data_source_id INTEGER NOT NULL REFERENCES data_sources(source_id),
    parameter_id VARCHAR(64) NOT NULL,
    asset_id VARCHAR(64) REFERENCES assets(asset_id),
    collection_frequency INTEGER NOT NULL,
    collection_method VARCHAR(32) DEFAULT 'polling' CHECK (collection_method IN ('polling', 'event_based', 'streaming')),
    active BOOLEAN DEFAULT true,
    next_collection TIMESTAMP WITH TIME ZONE,
    last_collection TIMESTAMP WITH TIME ZONE,
    last_successful_collection TIMESTAMP WITH TIME ZONE,
    failure_count INTEGER DEFAULT 0,
    max_failures INTEGER DEFAULT 5,
    retry_policy JSONB,
    data_retention_days INTEGER DEFAULT 365,
    aggregation_rules JSONB,
    quality_checks JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 9: Data Pipelines - Data processing workflow configuration
CREATE TABLE IF NOT EXISTS data_pipelines (
    pipeline_id SERIAL PRIMARY KEY,
    pipeline_name VARCHAR(128) NOT NULL,
    source_id INTEGER REFERENCES data_sources(source_id),
    pipeline_type VARCHAR(32) DEFAULT 'real_time' CHECK (pipeline_type IN ('real_time', 'batch', 'streaming')),
    processing_steps JSONB NOT NULL,
    transformation_rules JSONB,
    quality_checks JSONB,
    output_targets JSONB,
    error_handling JSONB,
    monitoring JSONB,
    schedule VARCHAR(64),
    active BOOLEAN DEFAULT true,
    last_run TIMESTAMP WITH TIME ZONE,
    last_success TIMESTAMP WITH TIME ZONE,
    performance_metrics JSONB,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 10: Staging Metric Transformations - Data transformation staging
CREATE TABLE IF NOT EXISTS staging_metric_transformations (
    transform_id SERIAL PRIMARY KEY,
    metric_id VARCHAR(64) NOT NULL,
    source_parameter VARCHAR(64) NOT NULL,
    transformation_type VARCHAR(32) NOT NULL CHECK (transformation_type IN ('calculation', 'conversion', 'aggregation', 'validation')),
    transformation_formula TEXT,
    input_unit VARCHAR(32),
    output_unit VARCHAR(32),
    conversion_factor NUMERIC,
    validation_rules JSONB,
    quality_score NUMERIC CHECK (quality_score BETWEEN 0 AND 1),
    processing_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    raw_value NUMERIC,
    transformed_value NUMERIC,
    error_message TEXT,
    processing_status VARCHAR(32) DEFAULT 'pending',
    batch_id VARCHAR(64),
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 11: Data Quality Rules - Data validation configuration
CREATE TABLE IF NOT EXISTS data_quality_rules (
    rule_id SERIAL PRIMARY KEY,
    rule_name VARCHAR(128) NOT NULL,
    rule_type VARCHAR(32) NOT NULL CHECK (rule_type IN ('range_check', 'format_check', 'consistency_check', 'completeness_check', 'accuracy_check')),
    target_table VARCHAR(64) NOT NULL,
    target_field VARCHAR(64) NOT NULL,
    validation_criteria JSONB NOT NULL,
    severity VARCHAR(16) DEFAULT 'Medium' CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
    action_on_failure VARCHAR(32) DEFAULT 'flag' CHECK (action_on_failure IN ('reject', 'flag', 'correct', 'warn')),
    correction_logic JSONB,
    enabled BOOLEAN DEFAULT true,
    success_count INTEGER DEFAULT 0,
    failure_count INTEGER DEFAULT 0,
    last_executed TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 12: Data Lineage Logs - Data transformation tracking
CREATE TABLE IF NOT EXISTS data_lineage_logs (
    log_id SERIAL PRIMARY KEY,
    source_table VARCHAR(64) NOT NULL,
    source_record_id VARCHAR(64) NOT NULL,
    target_table VARCHAR(64) NOT NULL,
    target_record_id VARCHAR(64) NOT NULL,
    transformation_type VARCHAR(32) NOT NULL,
    transformation_details JSONB,
    processing_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    data_quality_score NUMERIC CHECK (data_quality_score BETWEEN 0 AND 1),
    processing_errors JSONB,
    pipeline_id INTEGER REFERENCES data_pipelines(pipeline_id),
    batch_id VARCHAR(64),
    processing_duration_ms INTEGER,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 13: Workflows - Automated workflow definitions
CREATE TABLE IF NOT EXISTS workflows (
    workflow_id SERIAL PRIMARY KEY,
    workflow_name VARCHAR(128) NOT NULL,
    workflow_type VARCHAR(32) NOT NULL CHECK (workflow_type IN ('maintenance', 'alert_response', 'data_validation', 'compliance_check', 'emergency_response')),
    trigger_conditions JSONB NOT NULL,
    workflow_steps JSONB NOT NULL,
    approval_required BOOLEAN DEFAULT false,
    approval_roles JSONB,
    timeout_minutes INTEGER DEFAULT 60,
    retry_policy JSONB,
    notification_settings JSONB,
    active BOOLEAN DEFAULT true,
    execution_count INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    failure_count INTEGER DEFAULT 0,
    last_execution TIMESTAMP WITH TIME ZONE,
    average_duration INTEGER,
    created_by VARCHAR(32),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 14: Workflow Executions - Workflow execution tracking
CREATE TABLE IF NOT EXISTS workflow_executions (
    execution_id SERIAL PRIMARY KEY,
    workflow_id INTEGER NOT NULL REFERENCES workflows(workflow_id),
    trigger_event JSONB,
    execution_status VARCHAR(32) DEFAULT 'running' CHECK (execution_status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    execution_data JSONB,
    error_message TEXT,
    current_step INTEGER DEFAULT 1,
    total_steps INTEGER,
    executed_by VARCHAR(32),
    approved_by VARCHAR(32),
    approved_at TIMESTAMP WITH TIME ZONE,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 15: Scenario Configurations - What-if analysis configurations
CREATE TABLE IF NOT EXISTS scenario_configurations (
    config_id SERIAL PRIMARY KEY,
    scenario_name VARCHAR(128) NOT NULL,
    scenario_type VARCHAR(32) NOT NULL CHECK (scenario_type IN ('what_if', 'optimization', 'emergency', 'capacity_planning')),
    base_conditions JSONB NOT NULL,
    variable_parameters JSONB NOT NULL,
    constraints JSONB,
    optimization_targets JSONB,
    simulation_duration INTEGER DEFAULT 3600,
    time_step INTEGER DEFAULT 60,
    model_configuration JSONB,
    results_storage VARCHAR(128),
    status VARCHAR(32) DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'archived')),
    created_by VARCHAR(32) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 16: Users - User management and authentication
CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(32) PRIMARY KEY,
    username VARCHAR(64) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(128) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('System_Admin', 'Plant_Manager', 'Operations_Supervisor', 'Maintenance_Technician', 'Business_Analyst', 'Compliance_Officer')),
    department VARCHAR(64),
    phone VARCHAR(32),
    active BOOLEAN DEFAULT true,
    last_login TIMESTAMP WITH TIME ZONE,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    password_changed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    must_change_password BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 17: User Sessions - Session management
CREATE TABLE IF NOT EXISTS user_sessions (
    session_id VARCHAR(128) PRIMARY KEY,
    user_id VARCHAR(32) NOT NULL REFERENCES users(user_id),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    active BOOLEAN DEFAULT true,
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 18: Audit Logs - System audit and compliance tracking
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id SERIAL PRIMARY KEY,
    user_id VARCHAR(32) REFERENCES users(user_id),
    action VARCHAR(64) NOT NULL,
    resource_type VARCHAR(32) NOT NULL,
    resource_id VARCHAR(64),
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    result VARCHAR(32) DEFAULT 'success' CHECK (result IN ('success', 'failure', 'partial')),
    error_message TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 19: Notifications - Notification queue and history
CREATE TABLE IF NOT EXISTS notifications (
    notification_id SERIAL PRIMARY KEY,
    recipient_id VARCHAR(32) REFERENCES users(user_id),
    notification_type VARCHAR(32) NOT NULL CHECK (notification_type IN ('alert', 'maintenance', 'workflow', 'system')),
    channel VARCHAR(32) NOT NULL CHECK (channel IN ('email', 'sms', 'push', 'dashboard')),
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(16) DEFAULT 'Medium' CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
    status VARCHAR(32) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'cancelled')),
    scheduled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    error_message TEXT,
    metadata JSONB,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 20: System Configuration - Global system settings
CREATE TABLE IF NOT EXISTS system_configuration (
    config_id SERIAL PRIMARY KEY,
    config_key VARCHAR(64) UNIQUE NOT NULL,
    config_value TEXT NOT NULL,
    config_type VARCHAR(32) DEFAULT 'string' CHECK (config_type IN ('string', 'number', 'boolean', 'json')),
    description TEXT,
    category VARCHAR(32) DEFAULT 'general',
    editable BOOLEAN DEFAULT true,
    requires_restart BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(32),
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 21: Performance Metrics - System performance tracking
CREATE TABLE IF NOT EXISTS performance_metrics (
    metric_id SERIAL PRIMARY KEY,
    metric_name VARCHAR(64) NOT NULL,
    metric_value NUMERIC NOT NULL,
    metric_unit VARCHAR(32),
    metric_category VARCHAR(32) NOT NULL,
    component VARCHAR(64),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    additional_data JSONB,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 22: Integration Logs - External system integration tracking
CREATE TABLE IF NOT EXISTS integration_logs (
    log_id SERIAL PRIMARY KEY,
    integration_name VARCHAR(64) NOT NULL,
    operation VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL CHECK (status IN ('success', 'failure', 'timeout', 'retry')),
    request_data JSONB,
    response_data JSONB,
    error_message TEXT,
    duration_ms INTEGER,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Table 23: Asset Relationships - Complex asset relationships
CREATE TABLE IF NOT EXISTS asset_relationships (
    relationship_id SERIAL PRIMARY KEY,
    source_asset_id VARCHAR(64) NOT NULL REFERENCES assets(asset_id),
    target_asset_id VARCHAR(64) NOT NULL REFERENCES assets(asset_id),
    relationship_type VARCHAR(32) NOT NULL CHECK (relationship_type IN ('parent_child', 'upstream_downstream', 'utility_connection', 'control_dependency', 'shared_resource')),
    relationship_data JSONB,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL,
    UNIQUE(source_asset_id, target_asset_id, relationship_type)
);

-- Table 24: Compliance Records - Regulatory compliance tracking
CREATE TABLE IF NOT EXISTS compliance_records (
    record_id SERIAL PRIMARY KEY,
    asset_id VARCHAR(64) REFERENCES assets(asset_id),
    regulation_name VARCHAR(128) NOT NULL,
    regulation_type VARCHAR(32) NOT NULL CHECK (regulation_type IN ('environmental', 'safety', 'operational', 'financial')),
    compliance_status VARCHAR(32) NOT NULL CHECK (compliance_status IN ('compliant', 'non_compliant', 'pending', 'expired')),
    assessment_date DATE NOT NULL,
    next_assessment_date DATE,
    assessor VARCHAR(64),
    findings TEXT,
    corrective_actions JSONB,
    evidence_documents JSONB,
    penalty_amount NUMERIC DEFAULT 0,
    deadline TIMESTAMP WITH TIME ZONE,
    risk_level VARCHAR(16) CHECK (risk_level IN ('Critical', 'High', 'Medium', 'Low')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    tenant_id VARCHAR(50) NOT NULL
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_assets_tenant_hierarchy ON assets(tenant_id, hierarchy_level);
CREATE INDEX IF NOT EXISTS idx_assets_parent ON assets(parent_asset_id);
CREATE INDEX IF NOT EXISTS idx_assets_type_status ON assets(asset_type, status);

CREATE INDEX IF NOT EXISTS idx_time_series_timestamp ON time_series_data(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_time_series_asset_time ON time_series_data(asset_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_time_series_metric_time ON time_series_data(metric_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_time_series_tenant ON time_series_data(tenant_id);

CREATE INDEX IF NOT EXISTS idx_alerts_asset_status ON alerts(asset_id, alert_type) WHERE resolved_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_alerts_severity_created ON alerts(severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_tenant ON alerts(tenant_id);

CREATE INDEX IF NOT EXISTS idx_maintenance_asset_status ON maintenance(asset_id, maintenance_status);
CREATE INDEX IF NOT EXISTS idx_maintenance_scheduled ON maintenance(scheduled_date) WHERE maintenance_status IN ('Scheduled', 'In_Progress');
CREATE INDEX IF NOT EXISTS idx_maintenance_tenant ON maintenance(tenant_id);

CREATE INDEX IF NOT EXISTS idx_data_sources_type_active ON data_sources(source_type, active);
CREATE INDEX IF NOT EXISTS idx_data_sources_tenant ON data_sources(tenant_id);

CREATE INDEX IF NOT EXISTS idx_thresholds_parameter ON thresholds(parameter_id, enabled);
CREATE INDEX IF NOT EXISTS idx_thresholds_asset ON thresholds(asset_id, enabled);

CREATE INDEX IF NOT EXISTS idx_workflows_type_active ON workflows(workflow_type, active);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_status ON workflow_executions(execution_status, started_at);

CREATE INDEX IF NOT EXISTS idx_users_tenant_active ON users(tenant_id, active);
CREATE INDEX IF NOT EXISTS idx_user_sessions_active ON user_sessions(user_id, active, expires_at);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_time ON audit_logs(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource_type, resource_id);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_status ON notifications(recipient_id, status);
CREATE INDEX IF NOT EXISTS idx_compliance_records_asset_status ON compliance_records(asset_id, compliance_status);

-- Convert time_series_data to TimescaleDB hypertable
SELECT create_hypertable('time_series_data', 'timestamp', if_not_exists => TRUE);

-- Create continuous aggregates for common time-based queries
CREATE MATERIALIZED VIEW IF NOT EXISTS hourly_asset_metrics
WITH (timescaledb.continuous) AS
SELECT 
    time_bucket('1 hour', timestamp) AS hour,
    asset_id,
    metric_id,
    AVG(value) AS avg_value,
    MIN(value) AS min_value,
    MAX(value) AS max_value,
    COUNT(*) AS data_points,
    tenant_id
FROM time_series_data
GROUP BY hour, asset_id, metric_id, tenant_id
WITH NO DATA;

-- Add refresh policy for continuous aggregate
SELECT add_continuous_aggregate_policy('hourly_asset_metrics',
    start_offset => INTERVAL '3 hours',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour',
    if_not_exists => TRUE);

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_assets_updated_at BEFORE UPDATE ON assets 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_data_sources_updated_at BEFORE UPDATE ON data_sources 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_thresholds_updated_at BEFORE UPDATE ON thresholds 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_maintenance_updated_at BEFORE UPDATE ON maintenance 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_parts_updated_at BEFORE UPDATE ON parts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions to application user
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO dtapp;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO dtapp;

-- Log schema creation completion
SELECT 'Database schema created successfully with all 24 tables' as status;