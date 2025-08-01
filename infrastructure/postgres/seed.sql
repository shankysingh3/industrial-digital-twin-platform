-- Digital Twin Platform Seed Data
-- Initial data for testing and development

-- Insert default system configuration
INSERT INTO system_configuration (config_key, config_value, config_type, description, category, tenant_id) VALUES
('system_name', 'Digital Twin Platform', 'string', 'System display name', 'general', 'default'),
('data_retention_days', '365', 'number', 'Default data retention period in days', 'data', 'default'),
('alert_timeout_minutes', '30', 'number', 'Default alert acknowledgment timeout', 'alerts', 'default'),
('maintenance_buffer_hours', '24', 'number', 'Maintenance scheduling buffer in hours', 'maintenance', 'default'),
('max_concurrent_workflows', '10', 'number', 'Maximum concurrent workflow executions', 'workflows', 'default'),
('enable_predictive_maintenance', 'true', 'boolean', 'Enable ML-based predictive maintenance', 'ml', 'default'),
('notification_batch_size', '100', 'number', 'Notification processing batch size', 'notifications', 'default'),
('data_quality_threshold', '0.95', 'number', 'Minimum acceptable data quality score', 'data', 'default')
ON CONFLICT (config_key) DO NOTHING;

-- Insert default admin user
INSERT INTO users (user_id, username, email, full_name, password_hash, role, department, active, tenant_id) VALUES
('admin001', 'admin', 'admin@digitaltwin.com', 'System Administrator', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewuD.93G5Kl/VxO2', 'System_Admin', 'IT', true, 'default'),
('plant001', 'plant_manager', 'plant.manager@digitaltwin.com', 'Plant Manager', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewuD.93G5Kl/VxO2', 'Plant_Manager', 'Operations', true, 'default'),
('ops001', 'operations', 'operations@digitaltwin.com', 'Operations Supervisor', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewuD.93G5Kl/VxO2', 'Operations_Supervisor', 'Operations', true, 'default'),
('maint001', 'maintenance', 'maintenance@digitaltwin.com', 'Maintenance Technician', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewuD.93G5Kl/VxO2', 'Maintenance_Technician', 'Maintenance', true, 'default')
ON CONFLICT (user_id) DO NOTHING;

-- Insert sample asset hierarchy (9 levels)
-- Level 1: Company
INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id) VALUES
('COMP001', 'Industrial Manufacturing Corp', 'Company', 1, 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 2: Business Unit
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, location, status, tenant_id) VALUES
('BU001', 'Petrochemical Division', 'Business', 'COMP001', 2, 'North America', 'Active', 'default'),
('BU002', 'Water Treatment Division', 'Business', 'COMP001', 2, 'Europe', 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 3: Plant/Facility
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, location, status, capacity, field_name, tenant_id) VALUES
('PLANT001', 'Houston Refinery', 'Plant', 'BU001', 3, 'Houston, TX, USA', 'Active', 150000, 'Houston Field', 'default'),
('PLANT002', 'Water Treatment Plant A', 'Plant', 'BU002', 3, 'Amsterdam, Netherlands', 'Active', 50000, 'Amsterdam Site', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 4: System
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, system_code, status, tenant_id) VALUES
('SYS001', 'Crude Distillation Unit', 'System', 'PLANT001', 4, 'CDU', 'Active', 'default'),
('SYS002', 'Primary Treatment System', 'System', 'PLANT002', 4, 'PTS', 'Active', 'default'),
('SYS003', 'Secondary Treatment System', 'System', 'PLANT002', 4, 'STS', 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 5: Equipment
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, tag_number, criticality, manufacturer, model, status, tenant_id) VALUES
('EQ001', 'Distillation Column T-101', 'Equipment', 'SYS001', 5, 'T-101', 'Critical', 'Koch-Glitsch', 'KG-Tower-2000', 'Active', 'default'),
('EQ002', 'Primary Clarifier PC-201', 'Equipment', 'SYS002', 5, 'PC-201', 'High', 'WesTech', 'Clarifier-XL', 'Active', 'default'),
('EQ003', 'Aeration Tank AT-301', 'Equipment', 'SYS003', 5, 'AT-301', 'High', 'Parkson', 'BioMix-500', 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 6: SubEquipment
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, tag_number, equipment_subtype, status, tenant_id) VALUES
('SUB001', 'Column Internals Package', 'SubEquipment', 'EQ001', 6, 'T-101-INT', 'Internals', 'Active', 'default'),
('SUB002', 'Clarifier Drive Unit', 'SubEquipment', 'EQ002', 6, 'PC-201-DRIVE', 'Drive_System', 'Active', 'default'),
('SUB003', 'Aeration Blower Package', 'SubEquipment', 'EQ003', 6, 'AT-301-BLOW', 'Blower', 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 7: Maintainable Item
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, tag_number, status, tenant_id) VALUES
('MAINT001', 'Distillation Trays', 'Maintainable', 'SUB001', 7, 'T-101-TRAYS', 'Active', 'default'),
('MAINT002', 'Drive Motor', 'Maintainable', 'SUB002', 7, 'PC-201-MOT', 'Active', 'default'),
('MAINT003', 'Blower Motor', 'Maintainable', 'SUB003', 7, 'AT-301-BMOT', 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 8: Component
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, status, tenant_id) VALUES
('COMP001_L8', 'Tray Support Ring', 'Component', 'MAINT001', 8, 'Active', 'default'),
('COMP002_L8', 'Motor Bearing Housing', 'Component', 'MAINT002', 8, 'Active', 'default'),
('COMP003_L8', 'Impeller Assembly', 'Component', 'MAINT003', 8, 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Level 9: Part
INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, status, tenant_id) VALUES
('PART001', 'Support Ring Bolt', 'Part', 'COMP001_L8', 9, 'Active', 'default'),
('PART002', 'Bearing Seal', 'Part', 'COMP002_L8', 9, 'Active', 'default'),
('PART003', 'Impeller Blade', 'Part', 'COMP003_L8', 9, 'Active', 'default')
ON CONFLICT (asset_id) DO NOTHING;

-- Insert sample data sources
INSERT INTO data_sources (source_name, source_type, protocol, host_address, port, connection_details, active, tenant_id) VALUES
('PI System Historian', 'PI_System', 'PI-SDK', '192.168.1.100', 5450, '{"server_name": "PI-HISTORIAN-01", "authentication": "windows"}', true, 'default'),
('Wonderware Historian', 'Wonderware', 'OLEDB', '192.168.1.101', 1433, '{"database": "Runtime", "provider": "SQLOLEDB"}', true, 'default'),
('OPC-UA Server', 'OPC-UA', 'OPC-UA', '192.168.1.102', 4840, '{"security_mode": "None", "security_policy": "None"}', true, 'default'),
('Modbus TCP Gateway', 'Modbus', 'Modbus_TCP', '192.168.1.103', 502, '{"device_id": 1, "timeout": 5000}', true, 'default'),
('MQTT Broker', 'IoT', 'MQTT', '192.168.1.104', 1883, '{"client_id": "dt_client", "keep_alive": 60}', true, 'default')
ON CONFLICT DO NOTHING;

-- Insert sample parts inventory
INSERT INTO parts (asset_id, part_number, part_name, part_type, manufacturer, current_stock, minimum_stock, reorder_point, unit_cost, lead_time_days, tenant_id) VALUES
('MAINT001', 'TRAY-001', 'Distillation Tray Assembly', 'Capital', 'Koch-Glitsch', 2, 1, 2, 15000.00, 30, 'default'),
('MAINT002', 'MOTOR-15HP', '15HP Electric Motor', 'Capital', 'Siemens', 1, 1, 1, 3500.00, 14, 'default'),
('MAINT003', 'BEARING-6308', 'Deep Groove Ball Bearing', 'Repairable', 'SKF', 10, 5, 8, 125.50, 7, 'default'),
('PART002', 'SEAL-NBR-25', 'Nitrile Rubber Seal 25mm', 'Consumable', 'Parker', 50, 20, 30, 8.75, 3, 'default'),
('PART003', 'BLADE-IMP-304SS', 'Stainless Steel Impeller Blade', 'Repairable', 'Flowserve', 8, 2, 4, 450.00, 21, 'default')
ON CONFLICT DO NOTHING;

-- Insert sample thresholds
INSERT INTO thresholds (parameter_id, asset_id, threshold_type, alert_type, low_alarm, low_warning, high_warning, high_alarm, enabled, tenant_id) VALUES
('TEMP_001', 'EQ001', 'absolute', 'threshold_exceeded', 80.0, 85.0, 180.0, 190.0, true, 'default'),
('PRES_001', 'EQ001', 'absolute', 'threshold_exceeded', 1.0, 1.2, 4.8, 5.0, true, 'default'),
('FLOW_001', 'EQ002', 'absolute', 'threshold_exceeded', 50.0, 60.0, 850.0, 900.0, true, 'default'),
('LEVEL_001', 'EQ003', 'absolute', 'threshold_exceeded', 0.5, 1.0, 8.5, 9.0, true, 'default'),
('VIBR_001', 'MAINT002', 'statistical', 'threshold_exceeded', null, null, 2.5, 3.0, true, 'default')
ON CONFLICT DO NOTHING;

-- Insert sample maintenance schedules
INSERT INTO maintenance (asset_id, maintenance_type, work_order_number, scheduled_date, work_description, priority, estimated_duration, technician_id, tenant_id) VALUES
('EQ001', 'PM', 'WO-2024001', '2024-12-01 08:00:00+00', 'Monthly inspection of distillation column internals', 'High', 480, 'maint001', 'default'),
('EQ002', 'PM', 'WO-2024002', '2024-11-15 14:00:00+00', 'Quarterly maintenance of clarifier drive system', 'Medium', 240, 'maint001', 'default'),
('MAINT002', 'PdM', 'WO-2024003', '2024-11-20 09:00:00+00', 'Predictive maintenance based on vibration analysis', 'High', 360, 'maint001', 'default')
ON CONFLICT (work_order_number) DO NOTHING;

-- Insert sample workflows
INSERT INTO workflows (workflow_name, workflow_type, trigger_conditions, workflow_steps, active, tenant_id) VALUES
('Critical Alert Response', 'alert_response', 
 '{"alert_severity": "Critical", "categories": ["Safety", "Environmental"]}',
 '[{"step": 1, "action": "notify_supervisor", "timeout": 300}, {"step": 2, "action": "escalate_to_manager", "timeout": 900}, {"step": 3, "action": "activate_emergency_response", "timeout": 1800}]',
 true, 'default'),
('Preventive Maintenance Scheduling', 'maintenance',
 '{"maintenance_due_days": 7, "asset_criticality": ["Critical", "High"]}',
 '[{"step": 1, "action": "check_parts_availability"}, {"step": 2, "action": "schedule_technician"}, {"step": 3, "action": "create_work_order"}, {"step": 4, "action": "notify_operations"}]',
 true, 'default'),
('Data Quality Validation', 'data_validation',
 '{"data_quality_score": {"lt": 0.8}, "consecutive_failures": {"gt": 3}}',
 '[{"step": 1, "action": "flag_data_source"}, {"step": 2, "action": "notify_data_team"}, {"step": 3, "action": "initiate_calibration_check"}]',
 true, 'default')
ON CONFLICT DO NOTHING;

-- Insert sample data quality rules
INSERT INTO data_quality_rules (rule_name, rule_type, target_table, target_field, validation_criteria, severity, action_on_failure, enabled, tenant_id) VALUES
('Temperature Range Check', 'range_check', 'time_series_data', 'value', '{"min_value": -50, "max_value": 500, "parameter_types": ["temperature"]}', 'High', 'flag', true, 'default'),
('Pressure Range Check', 'range_check', 'time_series_data', 'value', '{"min_value": 0, "max_value": 100, "parameter_types": ["pressure"]}', 'High', 'flag', true, 'default'),
('Flow Rate Validation', 'range_check', 'time_series_data', 'value', '{"min_value": 0, "max_value": 10000, "parameter_types": ["flow"]}', 'Medium', 'flag', true, 'default'),
('Data Completeness Check', 'completeness_check', 'time_series_data', 'value', '{"required_fields": ["value", "timestamp", "asset_id"], "null_tolerance": 0.01}', 'Critical', 'reject', true, 'default')
ON CONFLICT DO NOTHING;

-- Insert sample compliance records
INSERT INTO compliance_records (asset_id, regulation_name, regulation_type, compliance_status, assessment_date, next_assessment_date, assessor, risk_level, tenant_id) VALUES
('PLANT001', 'EPA Clean Air Act', 'environmental', 'compliant', '2024-01-15', '2025-01-15', 'Environmental Consultant Inc.', 'Medium', 'default'),
('PLANT002', 'EU Water Framework Directive', 'environmental', 'compliant', '2024-03-20', '2024-09-20', 'EU Compliance Services', 'Low', 'default'),
('EQ001', 'OSHA Process Safety Management', 'safety', 'compliant', '2024-02-10', '2027-02-10', 'Safety Systems International', 'High', 'default'),
('EQ002', 'Local Water Discharge Permit', 'environmental', 'pending', '2024-10-01', '2024-12-01', 'Local Environmental Authority', 'Medium', 'default')
ON CONFLICT DO NOTHING;

-- Insert sample asset relationships
INSERT INTO asset_relationships (source_asset_id, target_asset_id, relationship_type, relationship_data, tenant_id) VALUES
('EQ001', 'EQ002', 'upstream_downstream', '{"flow_direction": "downstream", "media": "process_water"}', 'default'),
('SUB002', 'MAINT002', 'utility_connection', '{"connection_type": "electrical", "voltage": "480V"}', 'default'),
('MAINT003', 'SUB003', 'control_dependency', '{"control_type": "speed_control", "signal": "4-20mA"}', 'default')
ON CONFLICT (source_asset_id, target_asset_id, relationship_type) DO NOTHING;

-- Log seed data completion
SELECT 'Database seed data inserted successfully' as status;