-- Digital Twin Platform Stored Procedures
-- Comprehensive collection of stored procedures for asset management, alert processing, and data aggregation

-- Create update timestamp function first
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- ASSET MANAGEMENT PROCEDURES
-- =============================================================================

-- Get complete asset hierarchy for a given asset
CREATE OR REPLACE FUNCTION get_asset_hierarchy(
    p_asset_id VARCHAR(64),
    p_max_depth INT DEFAULT 10,
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    asset_id VARCHAR(64),
    asset_name VARCHAR(128),
    asset_type VARCHAR(32),
    parent_asset_id VARCHAR(64),
    hierarchy_level INTEGER,
    depth_from_root INTEGER,
    path TEXT
) AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE asset_tree AS (
        -- Base case: start with the specified asset
        SELECT 
            a.asset_id,
            a.asset_name,
            a.asset_type,
            a.parent_asset_id,
            a.hierarchy_level,
            0 as depth_from_root,
            a.asset_name::TEXT as path
        FROM assets a
        WHERE a.asset_id = p_asset_id 
        AND a.tenant_id = p_tenant_id
        
        UNION ALL
        
        -- Recursive case: get all children
        SELECT 
            a.asset_id,
            a.asset_name,
            a.asset_type,
            a.parent_asset_id,
            a.hierarchy_level,
            at.depth_from_root + 1,
            (at.path || ' -> ' || a.asset_name)::TEXT
        FROM assets a
        INNER JOIN asset_tree at ON a.parent_asset_id = at.asset_id
        WHERE at.depth_from_root < p_max_depth
        AND a.tenant_id = p_tenant_id
    )
    SELECT 
        at.asset_id,
        at.asset_name,
        at.asset_type,
        at.parent_asset_id,
        at.hierarchy_level,
        at.depth_from_root,
        at.path
    FROM asset_tree at
    ORDER BY at.depth_from_root, at.hierarchy_level;
END;
$$ LANGUAGE plpgsql;

-- Update asset status with cascade to children
CREATE OR REPLACE FUNCTION update_asset_status_cascade(
    p_asset_id VARCHAR(64),
    p_new_status VARCHAR(32),
    p_updated_by VARCHAR(32) DEFAULT 'system',
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    updated_count INTEGER,
    affected_assets TEXT[]
) AS $$
DECLARE
    v_affected_assets TEXT[] := ARRAY[]::TEXT[];
    v_count INTEGER := 0;
    v_asset_record RECORD;
BEGIN
    -- Validate status
    IF p_new_status NOT IN ('Active', 'Offline', 'Maintenance', 'Decommissioned') THEN
        RAISE EXCEPTION 'Invalid status: %. Must be one of: Active, Offline, Maintenance, Decommissioned', p_new_status;
    END IF;
    
    -- Get all assets in hierarchy
    FOR v_asset_record IN 
        SELECT asset_id, asset_name FROM get_asset_hierarchy(p_asset_id, 10, p_tenant_id)
    LOOP
        -- Update the asset status
        UPDATE assets 
        SET status = p_new_status, 
            updated_at = CURRENT_TIMESTAMP
        WHERE asset_id = v_asset_record.asset_id 
        AND tenant_id = p_tenant_id;
        
        -- Track affected assets
        v_affected_assets := array_append(v_affected_assets, v_asset_record.asset_id);
        v_count := v_count + 1;
        
        -- Log the change
        INSERT INTO audit_logs (
            user_id, action, resource_type, resource_id, 
            new_values, timestamp, tenant_id
        ) VALUES (
            p_updated_by, 'UPDATE_STATUS', 'asset', v_asset_record.asset_id,
            jsonb_build_object('status', p_new_status),
            CURRENT_TIMESTAMP, p_tenant_id
        );
    END LOOP;
    
    RETURN QUERY SELECT v_count, v_affected_assets;
END;
$$ LANGUAGE plpgsql;

-- Calculate asset KPIs for a time period
CREATE OR REPLACE FUNCTION calculate_asset_kpis(
    p_asset_id VARCHAR(64),
    p_start_time TIMESTAMP WITH TIME ZONE,
    p_end_time TIMESTAMP WITH TIME ZONE,
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    asset_id VARCHAR(64),
    kpi_name VARCHAR(64),
    kpi_value NUMERIC,
    kpi_unit VARCHAR(32),
    calculation_time TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    WITH asset_metrics AS (
        SELECT 
            tsd.metric_id,
            AVG(tsd.value) as avg_value,
            MIN(tsd.value) as min_value,
            MAX(tsd.value) as max_value,
            COUNT(*) as data_points,
            STDDEV(tsd.value) as std_dev
        FROM time_series_data tsd
        WHERE tsd.asset_id = p_asset_id
        AND tsd.timestamp BETWEEN p_start_time AND p_end_time
        AND tsd.tenant_id = p_tenant_id
        GROUP BY tsd.metric_id
    ),
    kpi_calculations AS (
        -- Availability calculation
        SELECT 
            p_asset_id as asset_id,
            'availability' as kpi_name,
            CASE 
                WHEN COUNT(*) > 0 THEN 
                    (COUNT(*) FILTER (WHERE a.status = 'Active')::NUMERIC / COUNT(*)::NUMERIC) * 100
                ELSE 0 
            END as kpi_value,
            'percentage' as kpi_unit
        FROM assets a
        WHERE a.asset_id = p_asset_id
        AND a.tenant_id = p_tenant_id
        
        UNION ALL
        
        -- Efficiency calculation (example: temperature efficiency)
        SELECT 
            p_asset_id,
            'temperature_efficiency',
            CASE 
                WHEN am.avg_value BETWEEN 50 AND 100 THEN 100
                WHEN am.avg_value < 50 THEN (am.avg_value / 50) * 100
                ELSE 100 - ((am.avg_value - 100) / 100) * 50
            END,
            'percentage'
        FROM asset_metrics am
        WHERE am.metric_id LIKE '%temperature%'
        LIMIT 1
        
        UNION ALL
        
        -- Data quality score
        SELECT 
            p_asset_id,
            'data_quality_score',
            AVG(
                CASE 
                    WHEN am.std_dev IS NULL OR am.std_dev = 0 THEN 90
                    WHEN am.std_dev < am.avg_value * 0.1 THEN 95
                    WHEN am.std_dev < am.avg_value * 0.2 THEN 85
                    ELSE 70
                END
            ),
            'percentage'
        FROM asset_metrics am
        
        UNION ALL
        
        -- Uptime calculation
        SELECT 
            p_asset_id,
            'uptime_hours',
            EXTRACT(EPOCH FROM (p_end_time - p_start_time)) / 3600,
            'hours'
    )
    SELECT 
        kc.asset_id,
        kc.kpi_name,
        ROUND(kc.kpi_value, 2),
        kc.kpi_unit,
        CURRENT_TIMESTAMP
    FROM kpi_calculations kc;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- ALERT PROCESSING PROCEDURES  
-- =============================================================================

-- Process threshold alerts for real-time monitoring
CREATE OR REPLACE FUNCTION process_threshold_alerts(
    p_metric_id VARCHAR(64),
    p_asset_id VARCHAR(64),
    p_current_value NUMERIC,
    p_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    alert_generated BOOLEAN,
    alert_id INTEGER,
    alert_type VARCHAR(32),
    severity VARCHAR(16)
) AS $$
DECLARE
    v_threshold_record RECORD;
    v_alert_id INTEGER;
    v_alert_generated BOOLEAN := FALSE;
    v_alert_type VARCHAR(32);
    v_severity VARCHAR(16);
BEGIN
    -- Get active thresholds for this metric/asset combination
    FOR v_threshold_record IN
        SELECT 
            t.threshold_id,
            t.alert_type,
            t.low_alarm,
            t.low_warning,
            t.high_warning,
            t.high_alarm,
            t.deadband,
            t.time_delay,
            t.priority
        FROM thresholds t
        WHERE (t.parameter_id = p_metric_id OR t.parameter_id = '*')
        AND (t.asset_id = p_asset_id OR t.asset_id IS NULL)
        AND t.enabled = true
        AND t.tenant_id = p_tenant_id
        ORDER BY t.priority DESC
    LOOP
        -- Check for critical alarm
        IF (v_threshold_record.high_alarm IS NOT NULL AND p_current_value > v_threshold_record.high_alarm) OR
           (v_threshold_record.low_alarm IS NOT NULL AND p_current_value < v_threshold_record.low_alarm) THEN
            v_alert_type := 'threshold_exceeded';
            v_severity := 'Critical';
            v_alert_generated := TRUE;
            
        -- Check for high warning
        ELSIF (v_threshold_record.high_warning IS NOT NULL AND p_current_value > v_threshold_record.high_warning) OR
              (v_threshold_record.low_warning IS NOT NULL AND p_current_value < v_threshold_record.low_warning) THEN
            v_alert_type := 'threshold_exceeded';
            v_severity := 'High';
            v_alert_generated := TRUE;
        END IF;
        
        -- Generate alert if threshold exceeded
        IF v_alert_generated THEN
            -- Check if similar alert exists in last 5 minutes (avoid spam)
            IF NOT EXISTS (
                SELECT 1 FROM alerts a
                WHERE a.asset_id = p_asset_id
                AND a.metric_id = p_metric_id
                AND a.alert_type = v_alert_type
                AND a.resolved_at IS NULL
                AND a.created_at > (p_timestamp - INTERVAL '5 minutes')
                AND a.tenant_id = p_tenant_id
            ) THEN
                -- Create new alert
                INSERT INTO alerts (
                    metric_id, asset_id, alert_type, message, severity,
                    alert_value, threshold_value, created_at, tenant_id
                ) VALUES (
                    p_metric_id, p_asset_id, v_alert_type,
                    format('Threshold exceeded for %s on asset %s. Current: %s, Threshold: %s', 
                           p_metric_id, p_asset_id, p_current_value,
                           COALESCE(v_threshold_record.high_alarm, v_threshold_record.low_alarm,
                                   v_threshold_record.high_warning, v_threshold_record.low_warning)),
                    v_severity, p_current_value,
                    COALESCE(v_threshold_record.high_alarm, v_threshold_record.low_alarm,
                            v_threshold_record.high_warning, v_threshold_record.low_warning),
                    p_timestamp, p_tenant_id
                ) RETURNING alert_id INTO v_alert_id;
                
                EXIT; -- Exit after first match to avoid duplicate alerts
            END IF;
        END IF;
    END LOOP;
    
    RETURN QUERY SELECT v_alert_generated, v_alert_id, v_alert_type, v_severity;
END;
$$ LANGUAGE plpgsql;

-- Escalate unacknowledged alerts based on time and severity
CREATE OR REPLACE FUNCTION escalate_unacknowledged_alerts(
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    escalated_count INTEGER,
    escalated_alerts INTEGER[]
) AS $$
DECLARE
    v_alert_record RECORD;
    v_escalated_count INTEGER := 0;
    v_escalated_alerts INTEGER[] := ARRAY[]::INTEGER[];
    v_escalation_time INTERVAL;
BEGIN
    -- Process unacknowledged alerts
    FOR v_alert_record IN
        SELECT 
            a.alert_id,
            a.severity,
            a.created_at,
            a.escalation_level,
            a.message,
            a.asset_id
        FROM alerts a
        WHERE a.acknowledged_at IS NULL
        AND a.resolved_at IS NULL
        AND a.tenant_id = p_tenant_id
        ORDER BY a.severity DESC, a.created_at ASC
    LOOP
        -- Determine escalation time based on severity
        v_escalation_time := CASE v_alert_record.severity
            WHEN 'Critical' THEN INTERVAL '15 minutes'
            WHEN 'High' THEN INTERVAL '30 minutes'
            WHEN 'Medium' THEN INTERVAL '1 hour'
            ELSE INTERVAL '2 hours'
        END;
        
        -- Check if alert should be escalated
        IF v_alert_record.created_at + v_escalation_time < CURRENT_TIMESTAMP THEN
            -- Update escalation level
            UPDATE alerts 
            SET escalation_level = CASE 
                WHEN escalation_level IS NULL OR escalation_level = 'Operations_Supervisor' THEN 'Area_Manager'
                WHEN escalation_level = 'Area_Manager' THEN 'HSE_Manager'
                WHEN escalation_level = 'HSE_Manager' THEN 'Plant_Manager'
                ELSE escalation_level
            END,
            updated_at = CURRENT_TIMESTAMP
            WHERE alert_id = v_alert_record.alert_id;
            
            -- Create notification for escalation
            INSERT INTO notifications (
                notification_type, channel, subject, message, priority,
                status, scheduled_at, tenant_id
            ) VALUES (
                'alert', 'email',
                format('ESCALATED: %s Alert on Asset %s', v_alert_record.severity, v_alert_record.asset_id),
                format('Alert has been escalated due to no acknowledgment. Original message: %s', v_alert_record.message),
                v_alert_record.severity, 'pending', CURRENT_TIMESTAMP, p_tenant_id
            );
            
            v_escalated_count := v_escalated_count + 1;
            v_escalated_alerts := array_append(v_escalated_alerts, v_alert_record.alert_id);
        END IF;
    END LOOP;
    
    RETURN QUERY SELECT v_escalated_count, v_escalated_alerts;
END;
$$ LANGUAGE plpgsql;

-- Generate compliance alerts based on regulatory requirements
CREATE OR REPLACE FUNCTION generate_compliance_alerts(
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    compliance_alerts_created INTEGER,
    alert_details JSON
) AS $$
DECLARE
    v_compliance_record RECORD;
    v_alerts_created INTEGER := 0;
    v_alert_details JSON := '[]'::JSON;
    v_temp_json JSON;
BEGIN
    -- Check for expired compliance records
    FOR v_compliance_record IN
        SELECT 
            cr.record_id,
            cr.asset_id,
            cr.regulation_name,
            cr.compliance_status,
            cr.next_assessment_date,
            cr.risk_level
        FROM compliance_records cr
        WHERE cr.tenant_id = p_tenant_id
        AND (
            (cr.next_assessment_date < CURRENT_DATE AND cr.compliance_status != 'expired') OR
            (cr.compliance_status = 'non_compliant' AND cr.deadline < CURRENT_TIMESTAMP)
        )
    LOOP
        -- Create compliance alert
        INSERT INTO alerts (
            asset_id, alert_type, message, severity, alert_category,
            created_at, tenant_id
        ) VALUES (
            v_compliance_record.asset_id,
            'permit_deadline',
            format('Compliance violation: %s requires immediate attention for asset %s',
                   v_compliance_record.regulation_name, v_compliance_record.asset_id),
            CASE v_compliance_record.risk_level
                WHEN 'Critical' THEN 'Critical'
                WHEN 'High' THEN 'High'
                ELSE 'Medium'
            END,
            'Compliance',
            CURRENT_TIMESTAMP,
            p_tenant_id
        );
        
        -- Update compliance status
        UPDATE compliance_records
        SET compliance_status = 'expired',
            updated_at = CURRENT_TIMESTAMP
        WHERE record_id = v_compliance_record.record_id;
        
        v_alerts_created := v_alerts_created + 1;
        
        -- Build details JSON
        v_temp_json := json_build_object(
            'asset_id', v_compliance_record.asset_id,
            'regulation', v_compliance_record.regulation_name,
            'risk_level', v_compliance_record.risk_level
        );
        
        v_alert_details := (v_alert_details::jsonb || v_temp_json::jsonb)::json;
    END LOOP;
    
    RETURN QUERY SELECT v_alerts_created, v_alert_details;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- DATA AGGREGATION AND KPI PROCEDURES
-- =============================================================================

-- Calculate production efficiency for assets
CREATE OR REPLACE FUNCTION calculate_production_efficiency(
    p_asset_id VARCHAR(64),
    p_period VARCHAR(10) DEFAULT 'daily', -- 'hourly', 'daily', 'weekly', 'monthly'
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    time_bucket TIMESTAMP WITH TIME ZONE,
    efficiency_percentage NUMERIC,
    production_rate NUMERIC,
    target_rate NUMERIC,
    availability NUMERIC,
    quality_factor NUMERIC
) AS $$
DECLARE
    v_bucket_interval INTERVAL;
BEGIN
    -- Set bucket interval based on period
    v_bucket_interval := CASE p_period
        WHEN 'hourly' THEN INTERVAL '1 hour'
        WHEN 'daily' THEN INTERVAL '1 day'
        WHEN 'weekly' THEN INTERVAL '1 week'
        ELSE INTERVAL '1 day'
    END;
    
    RETURN QUERY
    WITH production_data AS (
        SELECT 
            time_bucket(v_bucket_interval, tsd.timestamp) as time_period,
            AVG(CASE WHEN tsd.metric_id LIKE '%production_rate%' THEN tsd.value END) as avg_production,
            AVG(CASE WHEN tsd.metric_id LIKE '%target_rate%' THEN tsd.value END) as avg_target,
            COUNT(CASE WHEN tsd.metric_id LIKE '%availability%' AND tsd.value > 0.8 THEN 1 END)::NUMERIC / 
            NULLIF(COUNT(CASE WHEN tsd.metric_id LIKE '%availability%' THEN 1 END)::NUMERIC, 0) as availability_ratio,
            AVG(CASE WHEN tsd.metric_id LIKE '%quality%' THEN tsd.value END) as avg_quality
        FROM time_series_data tsd
        WHERE tsd.asset_id = p_asset_id
        AND tsd.tenant_id = p_tenant_id
        AND tsd.timestamp > CURRENT_TIMESTAMP - INTERVAL '30 days'
        GROUP BY time_bucket(v_bucket_interval, tsd.timestamp)
    )
    SELECT 
        pd.time_period,
        CASE 
            WHEN pd.avg_target > 0 THEN 
                ROUND((pd.avg_production / pd.avg_target) * pd.availability_ratio * (pd.avg_quality / 100) * 100, 2)
            ELSE 0
        END,
        ROUND(COALESCE(pd.avg_production, 0), 2),
        ROUND(COALESCE(pd.avg_target, 0), 2),
        ROUND(COALESCE(pd.availability_ratio * 100, 0), 2),
        ROUND(COALESCE(pd.avg_quality, 100), 2)
    FROM production_data pd
    WHERE pd.time_period IS NOT NULL
    ORDER BY pd.time_period DESC;
END;
$$ LANGUAGE plpgsql;

-- Generate environmental reports for regulatory compliance
CREATE OR REPLACE FUNCTION generate_environmental_reports(
    p_site_id VARCHAR(64),
    p_report_date DATE DEFAULT CURRENT_DATE,
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    report_section VARCHAR(64),
    metric_name VARCHAR(64),
    current_value NUMERIC,
    regulatory_limit NUMERIC,
    compliance_status VARCHAR(32),
    unit VARCHAR(32)
) AS $$
BEGIN
    RETURN QUERY
    WITH site_assets AS (
        SELECT asset_id FROM assets 
        WHERE (parent_asset_id = p_site_id OR asset_id = p_site_id)
        AND tenant_id = p_tenant_id
    ),
    environmental_metrics AS (
        SELECT 
            CASE 
                WHEN tsd.metric_id LIKE '%emission%' THEN 'Emissions'
                WHEN tsd.metric_id LIKE '%water%' THEN 'Water Quality'
                WHEN tsd.metric_id LIKE '%waste%' THEN 'Waste Management'
                WHEN tsd.metric_id LIKE '%energy%' THEN 'Energy Consumption'
                ELSE 'Other'
            END as section,
            tsd.metric_id,
            AVG(tsd.value) as avg_value,
            tsd.unit
        FROM time_series_data tsd
        INNER JOIN site_assets sa ON tsd.asset_id = sa.asset_id
        WHERE DATE(tsd.timestamp) = p_report_date
        AND tsd.tenant_id = p_tenant_id
        GROUP BY tsd.metric_id, tsd.unit
    ),
    regulatory_limits AS (
        SELECT 
            'CO2_emission' as metric, 140.0 as limit_value, 'kg/h' as unit
        UNION ALL SELECT 'CH4_emission', 12.0, 'kg/h'
        UNION ALL SELECT 'NOx_emission', 20.0, 'kg/h'
        UNION ALL SELECT 'water_pH', 8.5, 'pH'
        UNION ALL SELECT 'water_TDS', 500.0, 'ppm'
    )
    SELECT 
        em.section,
        em.metric_id,
        ROUND(em.avg_value, 2),
        rl.limit_value,
        CASE 
            WHEN em.avg_value <= rl.limit_value THEN 'Compliant'
            WHEN em.avg_value <= rl.limit_value * 1.1 THEN 'Warning'
            ELSE 'Non-Compliant'
        END,
        em.unit
    FROM environmental_metrics em
    LEFT JOIN regulatory_limits rl ON em.metric_id LIKE '%' || rl.metric || '%'
    ORDER BY em.section, em.metric_id;
END;
$$ LANGUAGE plpgsql;

-- Update maintenance schedules based on asset conditions and usage
CREATE OR REPLACE FUNCTION update_maintenance_schedules(
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    updated_schedules INTEGER,
    created_work_orders INTEGER,
    schedule_details JSON
) AS $$
DECLARE
    v_asset_record RECORD;
    v_updated_count INTEGER := 0;
    v_created_count INTEGER := 0;
    v_details JSON := '[]'::JSON;
    v_condition_score NUMERIC;
    v_usage_factor NUMERIC;
BEGIN
    -- Process each active asset
    FOR v_asset_record IN
        SELECT 
            a.asset_id,
            a.asset_name,
            a.last_maintenance_date,
            a.next_maintenance_date,
            a.criticality
        FROM assets a
        WHERE a.status = 'Active'
        AND a.tenant_id = p_tenant_id
    LOOP
        -- Calculate asset condition score based on recent sensor data
        SELECT 
            AVG(CASE 
                WHEN tsd.metric_id LIKE '%vibration%' AND tsd.value > 10 THEN 0.7
                WHEN tsd.metric_id LIKE '%temperature%' AND tsd.value > 80 THEN 0.8
                WHEN tsd.metric_id LIKE '%pressure%' AND tsd.value < 5 THEN 0.6
                ELSE 1.0
            END)
        INTO v_condition_score
        FROM time_series_data tsd
        WHERE tsd.asset_id = v_asset_record.asset_id
        AND tsd.timestamp > CURRENT_TIMESTAMP - INTERVAL '7 days'
        AND tsd.tenant_id = p_tenant_id;
        
        -- Calculate usage factor
        SELECT COUNT(*) / 168.0 -- hours in a week
        INTO v_usage_factor
        FROM time_series_data tsd
        WHERE tsd.asset_id = v_asset_record.asset_id
        AND tsd.timestamp > CURRENT_TIMESTAMP - INTERVAL '7 days'
        AND tsd.value > 0
        AND tsd.tenant_id = p_tenant_id;
        
        v_condition_score := COALESCE(v_condition_score, 1.0);
        v_usage_factor := COALESCE(v_usage_factor, 0.5);
        
        -- Adjust maintenance schedule based on condition and usage
        IF v_condition_score < 0.8 OR v_usage_factor > 0.9 THEN
            -- Move maintenance forward
            UPDATE assets
            SET next_maintenance_date = CURRENT_DATE + INTERVAL '7 days',
                updated_at = CURRENT_TIMESTAMP
            WHERE asset_id = v_asset_record.asset_id;
            
            -- Create urgent maintenance work order
            INSERT INTO maintenance (
                asset_id, maintenance_type, work_description, priority,
                scheduled_date, maintenance_status, created_at, tenant_id
            ) VALUES (
                v_asset_record.asset_id,
                'PdM', -- Predictive Maintenance
                format('Predictive maintenance required for %s due to condition score: %s',
                       v_asset_record.asset_name, v_condition_score),
                CASE v_asset_record.criticality
                    WHEN 'Critical' THEN 'Critical'
                    WHEN 'High' THEN 'High'
                    ELSE 'Medium'
                END,
                CURRENT_DATE + INTERVAL '7 days',
                'Scheduled',
                CURRENT_TIMESTAMP,
                p_tenant_id
            );
            
            v_created_count := v_created_count + 1;
            
        ELSIF v_asset_record.next_maintenance_date < CURRENT_DATE THEN
            -- Create overdue maintenance work order
            INSERT INTO maintenance (
                asset_id, maintenance_type, work_description, priority,
                scheduled_date, maintenance_status, created_at, tenant_id
            ) VALUES (
                v_asset_record.asset_id,
                'PM', -- Preventive Maintenance
                format('Overdue preventive maintenance for %s', v_asset_record.asset_name),
                'High',
                CURRENT_DATE + INTERVAL '3 days',
                'Scheduled',
                CURRENT_TIMESTAMP,
                p_tenant_id
            );
            
            v_created_count := v_created_count + 1;
        END IF;
        
        v_updated_count := v_updated_count + 1;
    END LOOP;
    
    RETURN QUERY SELECT v_updated_count, v_created_count, v_details;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- UTILITY PROCEDURES
-- =============================================================================

-- Health check procedure to validate system status
CREATE OR REPLACE FUNCTION system_health_check(
    p_tenant_id VARCHAR(50) DEFAULT 'default'
)
RETURNS TABLE(
    component VARCHAR(64),
    status VARCHAR(32),
    details JSON,
    last_check TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        'database'::VARCHAR(64),
        'healthy'::VARCHAR(32),
        json_build_object(
            'tables_count', (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public'),
            'active_connections', (SELECT COUNT(*) FROM pg_stat_activity),
            'uptime_hours', EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - pg_postmaster_start_time())) / 3600
        ),
        CURRENT_TIMESTAMP
    
    UNION ALL
    
    SELECT 
        'time_series_data',
        CASE WHEN COUNT(*) > 0 THEN 'healthy' ELSE 'warning' END,
        json_build_object(
            'total_records', COUNT(*),
            'recent_records', COUNT(*) FILTER (WHERE timestamp > CURRENT_TIMESTAMP - INTERVAL '1 hour'),
            'oldest_record', MIN(timestamp),
            'newest_record', MAX(timestamp)
        ),
        CURRENT_TIMESTAMP
    FROM time_series_data
    WHERE tenant_id = p_tenant_id
    
    UNION ALL
    
    SELECT 
        'active_alerts',
        CASE WHEN COUNT(*) < 100 THEN 'healthy' ELSE 'warning' END,
        json_build_object(
            'total_active', COUNT(*),
            'critical_count', COUNT(*) FILTER (WHERE severity = 'Critical'),
            'unacknowledged', COUNT(*) FILTER (WHERE acknowledged_at IS NULL)
        ),
        CURRENT_TIMESTAMP
    FROM alerts
    WHERE resolved_at IS NULL
    AND tenant_id = p_tenant_id;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permissions to application user
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO dtapp;

-- Log completion
SELECT 'Stored procedures created successfully' as status;