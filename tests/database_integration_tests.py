#!/usr/bin/env python3
"""
Database Integration Tests for Digital Twin Platform
Tests all database operations, stored procedures, and data persistence for ADNOC deployment
"""

import pytest
import asyncio
import asyncpg
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from decimal import Decimal
import os
import sys

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DatabaseTestConfig:
    """Database test configuration"""
    HOST = os.getenv('DB_HOST', 'localhost')
    PORT = int(os.getenv('DB_PORT', '5433'))
    DATABASE = os.getenv('DB_NAME', 'digital_twin')
    USER = os.getenv('DB_USER', 'dtuser')
    PASSWORD = os.getenv('DB_PASSWORD', 'dtpassword')
    TENANT_ID = 'adnoc_test'

class DatabaseIntegrationTests:
    """Comprehensive database integration tests for ADNOC deployment"""
    
    def __init__(self):
        self.config = DatabaseTestConfig()
        self.connection = None
        self.test_data = {}
        
    async def setup_connection(self):
        """Establish database connection"""
        try:
            self.connection = await asyncpg.connect(
                host=self.config.HOST,
                port=self.config.PORT,
                database=self.config.DATABASE,
                user=self.config.USER,
                password=self.config.PASSWORD
            )
            logger.info("Database connection established")
        except Exception as e:
            logger.error(f"Failed to connect to database: {e}")
            raise
    
    async def cleanup_connection(self):
        """Close database connection"""
        if self.connection:
            await self.connection.close()
            logger.info("Database connection closed")
    
    async def cleanup_test_data(self):
        """Clean up test data after tests"""
        try:
            # Clean up in reverse dependency order
            tables = [
                'audit_logs', 'notifications', 'alerts', 'time_series_data',
                'maintenance', 'thresholds', 'data_sources', 'asset_relationships',
                'assets', 'users', 'user_sessions', 'metric_definitions',
                'rule_templates', 'hierarchy_definitions'
            ]
            
            for table in tables:
                await self.connection.execute(
                    f"DELETE FROM {table} WHERE tenant_id = $1",
                    self.config.TENANT_ID
                )
            
            logger.info("Test data cleaned up successfully")
        except Exception as e:
            logger.error(f"Failed to clean up test data: {e}")
    
    # =========================================================================
    # SCHEMA AND TABLE TESTS
    # =========================================================================
    
    async def test_database_schema(self):
        """Test that all required tables exist with proper structure"""
        logger.info("Testing database schema...")
        
        # Check that all 24 required tables exist
        required_tables = [
            'assets', 'time_series_data', 'data_sources', 'alerts', 'thresholds',
            'maintenance', 'parts', 'data_collection_schedules', 'data_pipelines',
            'staging_metric_transformations', 'data_quality_rules', 'data_lineage_logs',
            'workflows', 'workflow_executions', 'scenario_configurations', 'users',
            'user_sessions', 'audit_logs', 'notifications', 'system_configuration',
            'performance_metrics', 'integration_logs', 'asset_relationships',
            'compliance_records'
        ]
        
        existing_tables = await self.connection.fetch("""
            SELECT table_name FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        """)
        
        existing_table_names = [row['table_name'] for row in existing_tables]
        
        missing_tables = [table for table in required_tables if table not in existing_table_names]
        
        assert len(missing_tables) == 0, f"Missing required tables: {missing_tables}"
        
        # Check TimescaleDB hypertable
        hypertable_check = await self.connection.fetchval("""
            SELECT COUNT(*) FROM _timescaledb_catalog.hypertable 
            WHERE table_name = 'time_series_data'
        """)
        
        assert hypertable_check > 0, "time_series_data is not configured as TimescaleDB hypertable"
        
        logger.info("✓ Database schema validation passed")
        return True
    
    async def test_stored_procedures(self):
        """Test that all stored procedures are created and functional"""
        logger.info("Testing stored procedures...")
        
        required_procedures = [
            'get_asset_hierarchy',
            'update_asset_status_cascade',
            'calculate_asset_kpis',
            'process_threshold_alerts',
            'escalate_unacknowledged_alerts',
            'generate_compliance_alerts',
            'calculate_production_efficiency',
            'generate_environmental_reports',
            'update_maintenance_schedules',
            'system_health_check'
        ]
        
        existing_procedures = await self.connection.fetch("""
            SELECT routines.routine_name
            FROM information_schema.routines 
            WHERE routines.specific_schema='public' 
            AND routines.routine_type='FUNCTION'
        """)
        
        existing_names = [row['routine_name'] for row in existing_procedures]
        missing_procedures = [proc for proc in required_procedures if proc not in existing_names]
        
        assert len(missing_procedures) == 0, f"Missing stored procedures: {missing_procedures}"
        
        logger.info("✓ Stored procedures validation passed")
        return True
    
    # =========================================================================
    # ADNOC HIERARCHY TESTS
    # =========================================================================
    
    async def test_adnoc_hierarchy_creation(self):
        """Test ADNOC 8-level hierarchy creation"""
        logger.info("Testing ADNOC hierarchy creation...")
        
        # Create ADNOC 8-level hierarchy
        hierarchy_levels = [
            {"level_number": 1, "level_name": "Company", "level_code": "COMP", "level_description": "ADNOC Corporate", "is_required": True},
            {"level_number": 2, "level_name": "Business Unit", "level_code": "BU", "level_description": "Business division", "is_required": True},
            {"level_number": 3, "level_name": "Site/Field", "level_code": "SITE", "level_description": "Oil field or facility", "is_required": True},
            {"level_number": 4, "level_name": "Plant/Facility", "level_code": "PLANT", "level_description": "Processing plant", "is_required": True},
            {"level_number": 5, "level_name": "Area/Zone", "level_code": "AREA", "level_description": "Process area", "is_required": True},
            {"level_number": 6, "level_name": "Process Unit", "level_code": "UNIT", "level_description": "Process unit", "is_required": True},
            {"level_number": 7, "level_name": "Equipment/System", "level_code": "EQUIP", "level_description": "Equipment", "is_required": True},
            {"level_number": 8, "level_name": "Sensor/Tag", "level_code": "SENSOR", "level_description": "Measurement point", "is_required": True}
        ]
        
        # Insert hierarchy definitions
        for level in hierarchy_levels:
            hierarchy_id = await self.connection.fetchval("""
                INSERT INTO hierarchy_definitions 
                (tenant_id, level_number, level_name, level_code, level_description, is_required, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                RETURNING id
            """, self.config.TENANT_ID, level['level_number'], level['level_name'], 
                level['level_code'], level['level_description'], level['is_required'])
            
            self.test_data[f"hierarchy_{level['level_number']}"] = hierarchy_id
        
        # Verify hierarchy was created correctly
        created_levels = await self.connection.fetch("""
            SELECT level_number, level_name, level_code FROM hierarchy_definitions 
            WHERE tenant_id = $1 ORDER BY level_number
        """, self.config.TENANT_ID)
        
        assert len(created_levels) == 8, "Should have created 8 hierarchy levels"
        assert created_levels[0]['level_name'] == 'Company'
        assert created_levels[7]['level_name'] == 'Sensor/Tag'
        
        logger.info("✓ ADNOC hierarchy creation passed")
        return True
    
    async def test_adnoc_asset_structure(self):
        """Test ADNOC asset structure creation"""
        logger.info("Testing ADNOC asset structure...")
        
        # Create sample ADNOC asset structure
        assets_data = [
            # Level 1 - Company
            {"asset_id": "ADNOC", "asset_name": "Abu Dhabi National Oil Company", "asset_type": "Company", 
             "parent_asset_id": None, "hierarchy_level": 1, "location": "Abu Dhabi, UAE", "status": "Active"},
            
            # Level 2 - Business Units
            {"asset_id": "ADNOC_UPSTREAM", "asset_name": "ADNOC Upstream", "asset_type": "Business_Unit", 
             "parent_asset_id": "ADNOC", "hierarchy_level": 2, "location": "Abu Dhabi", "status": "Active"},
            {"asset_id": "ADNOC_DOWNSTREAM", "asset_name": "ADNOC Downstream", "asset_type": "Business_Unit", 
             "parent_asset_id": "ADNOC", "hierarchy_level": 2, "location": "Abu Dhabi", "status": "Active"},
            
            # Level 3 - Sites/Fields
            {"asset_id": "ZAKUM_FIELD", "asset_name": "Upper Zakum Field", "asset_type": "Oil_Field", 
             "parent_asset_id": "ADNOC_UPSTREAM", "hierarchy_level": 3, "location": "Offshore Abu Dhabi", "status": "Active"},
            {"asset_id": "RUWAIS_REFINERY", "asset_name": "Ruwais Refinery", "asset_type": "Refinery", 
             "parent_asset_id": "ADNOC_DOWNSTREAM", "hierarchy_level": 3, "location": "Ruwais, Abu Dhabi", "status": "Active"},
            
            # Level 4 - Plants/Facilities
            {"asset_id": "ZAKUM_PLATFORM_A", "asset_name": "Zakum Platform A", "asset_type": "Drilling_Platform", 
             "parent_asset_id": "ZAKUM_FIELD", "hierarchy_level": 4, "location": "Offshore", "status": "Active"},
            {"asset_id": "RUWAIS_CDU1", "asset_name": "Crude Distillation Unit 1", "asset_type": "Processing_Unit", 
             "parent_asset_id": "RUWAIS_REFINERY", "hierarchy_level": 4, "location": "Ruwais", "status": "Active"},
            
            # Level 5 - Areas/Zones
            {"asset_id": "ZAKUM_DRILLING_AREA", "asset_name": "Drilling Area", "asset_type": "Process_Area", 
             "parent_asset_id": "ZAKUM_PLATFORM_A", "hierarchy_level": 5, "location": "Platform A", "status": "Active"},
            {"asset_id": "CDU1_DISTILLATION_AREA", "asset_name": "Distillation Area", "asset_type": "Process_Area", 
             "parent_asset_id": "RUWAIS_CDU1", "hierarchy_level": 5, "location": "CDU1", "status": "Active"},
            
            # Level 6 - Process Units
            {"asset_id": "DRILL_UNIT_001", "asset_name": "Drilling Unit 001", "asset_type": "Drilling_Equipment", 
             "parent_asset_id": "ZAKUM_DRILLING_AREA", "hierarchy_level": 6, "location": "Platform A", "status": "Active"},
            {"asset_id": "DISTILLATION_TOWER_T101", "asset_name": "Distillation Tower T-101", "asset_type": "Tower", 
             "parent_asset_id": "CDU1_DISTILLATION_AREA", "hierarchy_level": 6, "location": "CDU1", "status": "Active"},
            
            # Level 7 - Equipment/Systems
            {"asset_id": "PUMP_P101", "asset_name": "Feed Pump P-101", "asset_type": "Pump", 
             "parent_asset_id": "DISTILLATION_TOWER_T101", "hierarchy_level": 7, "location": "CDU1", "status": "Active"},
            {"asset_id": "HEAT_EXCHANGER_E101", "asset_name": "Heat Exchanger E-101", "asset_type": "Heat_Exchanger", 
             "parent_asset_id": "DISTILLATION_TOWER_T101", "hierarchy_level": 7, "location": "CDU1", "status": "Active"},
            
            # Level 8 - Sensors/Tags
            {"asset_id": "TT_101", "asset_name": "Temperature Transmitter TT-101", "asset_type": "Temperature_Sensor", 
             "parent_asset_id": "PUMP_P101", "hierarchy_level": 8, "location": "P101", "status": "Active"},
            {"asset_id": "PT_102", "asset_name": "Pressure Transmitter PT-102", "asset_type": "Pressure_Sensor", 
             "parent_asset_id": "PUMP_P101", "hierarchy_level": 8, "location": "P101", "status": "Active"}
        ]
        
        # Insert assets
        for asset in assets_data:
            await self.connection.execute("""
                INSERT INTO assets 
                (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, 
                 location, status, created_at, updated_at, tenant_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $8)
            """, asset['asset_id'], asset['asset_name'], asset['asset_type'], 
                asset['parent_asset_id'], asset['hierarchy_level'], asset['location'], 
                asset['status'], self.config.TENANT_ID)
        
        self.test_data['assets_created'] = len(assets_data)
        
        # Test hierarchy retrieval using stored procedure
        hierarchy_result = await self.connection.fetch("""
            SELECT * FROM get_asset_hierarchy('ADNOC', 10, $1)
        """, self.config.TENANT_ID)
        
        assert len(hierarchy_result) == len(assets_data), "Should retrieve all assets in hierarchy"
        
        # Test asset relationships
        relationships_count = await self.connection.fetchval("""
            SELECT COUNT(*) FROM assets WHERE parent_asset_id IS NOT NULL AND tenant_id = $1
        """, self.config.TENANT_ID)
        
        assert relationships_count > 0, "Should have parent-child relationships"
        
        logger.info("✓ ADNOC asset structure creation passed")
        return True
    
    # =========================================================================
    # USER MANAGEMENT TESTS
    # =========================================================================
    
    async def test_user_role_management(self):
        """Test user and role management for ADNOC"""
        logger.info("Testing user role management...")
        
        # Create ADNOC users with different roles
        adnoc_users = [
            {"user_id": "admin001", "username": "adnoc_admin", "email": "admin@adnoc.ae", 
             "full_name": "ADNOC System Administrator", "role": "System_Admin", "department": "IT"},
            {"user_id": "plant001", "username": "plant_manager_ruwais", "email": "plant.mgr@adnoc.ae", 
             "full_name": "Ruwais Plant Manager", "role": "Plant_Manager", "department": "Operations"},
            {"user_id": "ops001", "username": "ops_supervisor_cdu1", "email": "ops.sup@adnoc.ae", 
             "full_name": "CDU1 Operations Supervisor", "role": "Operations_Supervisor", "department": "Operations"},
            {"user_id": "maint001", "username": "maintenance_tech_001", "email": "maint.tech@adnoc.ae", 
             "full_name": "Maintenance Technician 001", "role": "Maintenance_Technician", "department": "Maintenance"},
            {"user_id": "analyst001", "username": "business_analyst", "email": "analyst@adnoc.ae", 
             "full_name": "Senior Business Analyst", "role": "Business_Analyst", "department": "Analytics"},
            {"user_id": "compliance001", "username": "compliance_officer", "email": "compliance@adnoc.ae", 
             "full_name": "Environmental Compliance Officer", "role": "Compliance_Officer", "department": "HSE"}
        ]
        
        # Insert users
        for user in adnoc_users:
            await self.connection.execute("""
                INSERT INTO users 
                (user_id, username, email, full_name, password_hash, role, department, 
                 active, created_at, updated_at, tenant_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $9)
            """, user['user_id'], user['username'], user['email'], user['full_name'],
                '$2b$12$dummy_hash_for_testing', user['role'], user['department'], 
                True, self.config.TENANT_ID)
        
        self.test_data['users_created'] = len(adnoc_users)
        
        # Test user retrieval and role validation
        created_users = await self.connection.fetch("""
            SELECT user_id, username, role, department FROM users 
            WHERE tenant_id = $1 ORDER BY role
        """, self.config.TENANT_ID)
        
        assert len(created_users) == 6, "Should have created 6 users"
        
        # Verify all required roles are present
        roles = [user['role'] for user in created_users]
        required_roles = ['System_Admin', 'Plant_Manager', 'Operations_Supervisor', 
                         'Maintenance_Technician', 'Business_Analyst', 'Compliance_Officer']
        
        for role in required_roles:
            assert role in roles, f"Role {role} should be present"
        
        logger.info("✓ User role management passed")
        return True
    
    # =========================================================================
    # DATA INGESTION TESTS
    # =========================================================================
    
    async def test_time_series_data_ingestion(self):
        """Test time-series data ingestion for ADNOC assets"""
        logger.info("Testing time-series data ingestion...")
        
        # Create sample time-series data for ADNOC assets
        base_time = datetime.now()
        sensor_assets = ["TT_101", "PT_102"]
        metrics = ["temperature", "pressure", "flow_rate", "vibration"]
        
        test_data_points = []
        for i in range(100):  # Create 100 data points
            timestamp = base_time - timedelta(minutes=i)
            for asset in sensor_assets:
                for metric in metrics:
                    value = 50 + (i % 10) + (hash(f"{asset}_{metric}") % 20)
                    test_data_points.append({
                        'metric_id': f"{asset}_{metric}",
                        'source_id': f"SCADA_{asset}",
                        'asset_id': asset,
                        'timestamp': timestamp,
                        'value': value,
                        'unit': 'C' if metric == 'temperature' else 'bar' if metric == 'pressure' else 'L/min',
                        'data_source': 'OPC-UA',
                        'status': 'NORMAL',
                        'quality_score': 0.95,
                        'tenant_id': self.config.TENANT_ID
                    })
        
        # Batch insert time-series data
        await self.connection.executemany("""
            INSERT INTO time_series_data 
            (metric_id, source_id, asset_id, timestamp, value, unit, data_source, 
             status, quality_score, created_at, tenant_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP, $10)
        """, [(dp['metric_id'], dp['source_id'], dp['asset_id'], dp['timestamp'], 
               dp['value'], dp['unit'], dp['data_source'], dp['status'], 
               dp['quality_score'], dp['tenant_id']) for dp in test_data_points])
        
        self.test_data['timeseries_points'] = len(test_data_points)
        
        # Verify data was inserted correctly
        inserted_count = await self.connection.fetchval("""
            SELECT COUNT(*) FROM time_series_data WHERE tenant_id = $1
        """, self.config.TENANT_ID)
        
        assert inserted_count == len(test_data_points), "All data points should be inserted"
        
        # Test TimescaleDB time-bucket queries
        hourly_data = await self.connection.fetch("""
            SELECT 
                time_bucket('1 hour', timestamp) as hour,
                asset_id,
                AVG(value) as avg_value,
                COUNT(*) as data_points
            FROM time_series_data 
            WHERE tenant_id = $1 
            GROUP BY hour, asset_id 
            ORDER BY hour DESC
        """, self.config.TENANT_ID)
        
        assert len(hourly_data) > 0, "Should have hourly aggregated data"
        
        logger.info("✓ Time-series data ingestion passed")
        return True
    
    # =========================================================================
    # ALERT AND THRESHOLD TESTS
    # =========================================================================
    
    async def test_alert_threshold_processing(self):
        """Test alert processing and threshold management"""
        logger.info("Testing alert and threshold processing...")
        
        # Create thresholds for ADNOC assets
        thresholds_data = [
            {"parameter_id": "TT_101_temperature", "asset_id": "TT_101", "threshold_type": "absolute",
             "alert_type": "threshold_exceeded", "low_alarm": 10.0, "low_warning": 20.0,
             "high_warning": 80.0, "high_alarm": 90.0, "enabled": True},
            {"parameter_id": "PT_102_pressure", "asset_id": "PT_102", "threshold_type": "absolute",
             "alert_type": "threshold_exceeded", "low_alarm": 1.0, "low_warning": 2.0,
             "high_warning": 50.0, "high_alarm": 60.0, "enabled": True}
        ]
        
        # Insert thresholds
        for threshold in thresholds_data:
            threshold_id = await self.connection.fetchval("""
                INSERT INTO thresholds 
                (parameter_id, asset_id, threshold_type, alert_type, low_alarm, low_warning,
                 high_warning, high_alarm, enabled, created_at, updated_at, tenant_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $10)
                RETURNING threshold_id
            """, threshold['parameter_id'], threshold['asset_id'], threshold['threshold_type'],
                threshold['alert_type'], threshold['low_alarm'], threshold['low_warning'],
                threshold['high_warning'], threshold['high_alarm'], threshold['enabled'],
                self.config.TENANT_ID)
            
            self.test_data[f"threshold_{threshold['parameter_id']}"] = threshold_id
        
        # Test alert processing using stored procedure
        # Simulate high temperature reading
        alert_result = await self.connection.fetchrow("""
            SELECT * FROM process_threshold_alerts('TT_101_temperature', 'TT_101', 95.0, CURRENT_TIMESTAMP, $1)
        """, self.config.TENANT_ID)
        
        assert alert_result['alert_generated'] == True, "Should generate alert for high temperature"
        assert alert_result['severity'] == 'Critical', "Should be critical severity"
        
        # Verify alert was created in database
        created_alert = await self.connection.fetchrow("""
            SELECT alert_id, severity, alert_type, alert_value FROM alerts 
            WHERE asset_id = 'TT_101' AND metric_id = 'TT_101_temperature' 
            AND tenant_id = $1 ORDER BY created_at DESC LIMIT 1
        """, self.config.TENANT_ID)
        
        assert created_alert is not None, "Alert should be created in database"
        assert created_alert['severity'] == 'Critical'
        assert created_alert['alert_value'] == 95.0
        
        self.test_data['alert_id'] = created_alert['alert_id']
        
        logger.info("✓ Alert and threshold processing passed")
        return True
    
    # =========================================================================
    # KPI AND ANALYTICS TESTS
    # =========================================================================
    
    async def test_kpi_calculations(self):
        """Test KPI calculations for ADNOC assets"""
        logger.info("Testing KPI calculations...")
        
        # Test asset KPI calculation using stored procedure
        start_time = datetime.now() - timedelta(hours=24)  
        end_time = datetime.now()
        
        kpi_results = await self.connection.fetch("""
            SELECT * FROM calculate_asset_kpis('PUMP_P101', $1, $2, $3)
        """, start_time, end_time, self.config.TENANT_ID)
        
        assert len(kpi_results) > 0, "Should calculate KPIs for asset"
        
        # Verify KPI types
        kpi_names = [row['kpi_name'] for row in kpi_results]
        expected_kpis = ['availability', 'uptime_hours', 'data_quality_score']
        
        for kpi in expected_kpis:
            assert kpi in kpi_names, f"KPI {kpi} should be calculated"
        
        # Test production efficiency calculation
        efficiency_results = await self.connection.fetch("""
            SELECT * FROM calculate_production_efficiency('DISTILLATION_TOWER_T101', 'daily', $1)
        """, self.config.TENANT_ID)
        
        # Results may be empty if no production data, but function should execute without error
        assert efficiency_results is not None, "Production efficiency calculation should execute"
        
        logger.info("✓ KPI calculations passed")
        return True
    
    # =========================================================================
    # MAINTENANCE WORKFLOW TESTS
    # =========================================================================
    
    async def test_maintenance_workflows(self):
        """Test maintenance workflow management"""
        logger.info("Testing maintenance workflows...")
        
        # Create maintenance records for ADNOC assets
        maintenance_data = [
            {"asset_id": "PUMP_P101", "maintenance_type": "PM", "work_description": "Quarterly pump maintenance",
             "priority": "High", "scheduled_date": datetime.now() + timedelta(days=7),
             "maintenance_status": "Scheduled", "technician_id": "maint001"},
            {"asset_id": "HEAT_EXCHANGER_E101", "maintenance_type": "PdM", 
             "work_description": "Predictive maintenance based on vibration analysis",
             "priority": "Medium", "scheduled_date": datetime.now() + timedelta(days=14),
             "maintenance_status": "Scheduled", "technician_id": "maint001"},
            {"asset_id": "DISTILLATION_TOWER_T101", "maintenance_type": "CM", 
             "work_description": "Corrective maintenance - temperature sensor replacement",
             "priority": "Critical", "scheduled_date": datetime.now() + timedelta(days=1),
             "maintenance_status": "In_Progress", "technician_id": "maint001"}
        ]
        
        # Insert maintenance records
        for maint in maintenance_data:
            maint_id = await self.connection.fetchval("""
                INSERT INTO maintenance 
                (asset_id, maintenance_type, work_description, priority, scheduled_date,
                 maintenance_status, technician_id, created_at, updated_at, tenant_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $8)
                RETURNING maintenance_id
            """, maint['asset_id'], maint['maintenance_type'], maint['work_description'],
                maint['priority'], maint['scheduled_date'], maint['maintenance_status'],
                maint['technician_id'], self.config.TENANT_ID)
            
            self.test_data[f"maintenance_{maint['asset_id']}"] = maint_id
        
        # Test maintenance schedule update using stored procedure
        schedule_result = await self.connection.fetchrow("""
            SELECT * FROM update_maintenance_schedules($1)
        """, self.config.TENANT_ID)
        
        assert schedule_result is not None, "Maintenance schedule update should execute"
        
        # Verify maintenance records exist
        maintenance_count = await self.connection.fetchval("""
            SELECT COUNT(*) FROM maintenance WHERE tenant_id = $1
        """, self.config.TENANT_ID)
        
        assert maintenance_count >= len(maintenance_data), "Should have maintenance records"
        
        logger.info("✓ Maintenance workflows passed")
        return True
    
    # =========================================================================
    # COMPLIANCE AND AUDIT TESTS
    # =========================================================================
    
    async def test_compliance_and_audit(self):
        """Test compliance tracking and audit logging"""
        logger.info("Testing compliance and audit...")
        
        # Create compliance records for ADNOC
        compliance_data = [
            {"asset_id": "RUWAIS_REFINERY", "regulation_name": "UAE Environmental Law 24/1999",
             "regulation_type": "environmental", "compliance_status": "compliant",
             "assessment_date": datetime.now().date(), 
             "next_assessment_date": datetime.now().date() + timedelta(days=365),
             "risk_level": "Medium"},
            {"asset_id": "ZAKUM_FIELD", "regulation_name": "ADNOC HSE Management System",
             "regulation_type": "safety", "compliance_status": "compliant",
             "assessment_date": datetime.now().date(),
             "next_assessment_date": datetime.now().date() + timedelta(days=90),
             "risk_level": "High"}
        ]
        
        # Insert compliance records
        for comp in compliance_data:
            comp_id = await self.connection.fetchval("""
                INSERT INTO compliance_records 
                (asset_id, regulation_name, regulation_type, compliance_status,
                 assessment_date, next_assessment_date, risk_level, created_at, updated_at, tenant_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $8)
                RETURNING record_id
            """, comp['asset_id'], comp['regulation_name'], comp['regulation_type'],
                comp['compliance_status'], comp['assessment_date'], 
                comp['next_assessment_date'], comp['risk_level'], self.config.TENANT_ID)
            
            self.test_data[f"compliance_{comp['asset_id']}"] = comp_id
        
        # Test compliance alert generation
        compliance_alerts = await self.connection.fetchrow("""
            SELECT * FROM generate_compliance_alerts($1)
        """, self.config.TENANT_ID)
        
        assert compliance_alerts is not None, "Compliance alert generation should execute"
        
        # Create audit log entries
        audit_actions = [
            {"user_id": "admin001", "action": "CREATE_ASSET", "resource_type": "asset", 
             "resource_id": "PUMP_P101", "result": "success"},
            {"user_id": "ops001", "action": "UPDATE_THRESHOLD", "resource_type": "threshold", 
             "resource_id": "TT_101_temperature", "result": "success"},
            {"user_id": "maint001", "action": "CREATE_MAINTENANCE", "resource_type": "maintenance", 
             "resource_id": "MAINT_001", "result": "success"}
        ]
        
        # Insert audit logs
        for audit in audit_actions:
            await self.connection.execute("""
                INSERT INTO audit_logs 
                (user_id, action, resource_type, resource_id, result, timestamp, tenant_id)
                VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, $6)
            """, audit['user_id'], audit['action'], audit['resource_type'],
                audit['resource_id'], audit['result'], self.config.TENANT_ID)
        
        # Verify audit logs
        audit_count = await self.connection.fetchval("""
            SELECT COUNT(*) FROM audit_logs WHERE tenant_id = $1
        """, self.config.TENANT_ID)
        
        assert audit_count >= len(audit_actions), "Should have audit log entries"
        
        logger.info("✓ Compliance and audit passed")
        return True
    
    # =========================================================================
    # SYSTEM HEALTH TESTS
    # =========================================================================
    
    async def test_system_health_check(self):
        """Test system health check procedure"""
        logger.info("Testing system health check...")
        
        # Run system health check
        health_results = await self.connection.fetch("""
            SELECT * FROM system_health_check($1)
        """, self.config.TENANT_ID)
        
        assert len(health_results) >= 3, "Should check multiple system components"
        
        # Verify health check components
        components = [row['component'] for row in health_results]
        expected_components = ['database', 'time_series_data', 'active_alerts']
        
        for component in expected_components:
            assert component in components, f"Health check should include {component}"
        
        # All components should be healthy or have warnings, not failed
        for row in health_results:
            assert row['status'] in ['healthy', 'warning'], f"Component {row['component']} should be healthy or warning"
        
        logger.info("✓ System health check passed")
        return True
    
    # =========================================================================
    # PERFORMANCE TESTS
    # =========================================================================
    
    async def test_query_performance(self):
        """Test database query performance"""
        logger.info("Testing query performance...")
        
        # Test complex hierarchy query performance
        start_time = datetime.now()
        
        hierarchy_query = await self.connection.fetch("""
            WITH RECURSIVE asset_hierarchy AS (
                SELECT asset_id, asset_name, parent_asset_id, hierarchy_level, 0 as depth
                FROM assets WHERE asset_id = 'ADNOC' AND tenant_id = $1
                UNION ALL
                SELECT a.asset_id, a.asset_name, a.parent_asset_id, a.hierarchy_level, ah.depth + 1
                FROM assets a
                INNER JOIN asset_hierarchy ah ON a.parent_asset_id = ah.asset_id
                WHERE a.tenant_id = $1
            )
            SELECT COUNT(*) FROM asset_hierarchy
        """, self.config.TENANT_ID)
        
        hierarchy_time = (datetime.now() - start_time).total_seconds()
        assert hierarchy_time < 5.0, f"Hierarchy query took too long: {hierarchy_time}s"
        
        # Test time-series aggregation performance
        start_time = datetime.now()
        
        ts_query = await self.connection.fetch("""
            SELECT 
                time_bucket('1 hour', timestamp) as hour,
                asset_id,
                COUNT(*) as data_points,
                AVG(value) as avg_value
            FROM time_series_data 
            WHERE tenant_id = $1 
            AND timestamp > CURRENT_TIMESTAMP - INTERVAL '24 hours'
            GROUP BY hour, asset_id
            ORDER BY hour DESC
        """, self.config.TENANT_ID)
        
        ts_time = (datetime.now() - start_time).total_seconds()
        assert ts_time < 3.0, f"Time-series query took too long: {ts_time}s"
        
        logger.info("✓ Query performance tests passed")
        return True
    
    # =========================================================================
    # MAIN TEST RUNNER
    # =========================================================================
    
    async def run_all_tests(self):
        """Run all database integration tests"""
        logger.info("=" * 60)
        logger.info("STARTING ADNOC DATABASE INTEGRATION TESTS")
        logger.info("=" * 60)
        
        test_results = {}
        
        try:
            await self.setup_connection()
            
            # Run tests in logical order
            tests = [
                ("Database Schema", self.test_database_schema),
                ("Stored Procedures", self.test_stored_procedures),
                ("ADNOC Hierarchy", self.test_adnoc_hierarchy_creation),
                ("Asset Structure", self.test_adnoc_asset_structure),
                ("User Management", self.test_user_role_management),
                ("Data Ingestion", self.test_time_series_data_ingestion),
                ("Alert Processing", self.test_alert_threshold_processing),
                ("KPI Calculations", self.test_kpi_calculations),
                ("Maintenance Workflows", self.test_maintenance_workflows),
                ("Compliance & Audit", self.test_compliance_and_audit),
                ("System Health", self.test_system_health_check),
                ("Performance", self.test_query_performance)
            ]
            
            for test_name, test_func in tests:
                try:
                    logger.info(f"\n--- Running {test_name} Tests ---")
                    result = await test_func()
                    test_results[test_name] = "PASSED" if result else "FAILED"
                except Exception as e:
                    logger.error(f"{test_name} test failed: {e}")
                    test_results[test_name] = f"FAILED: {str(e)}"
            
        except Exception as e:
            logger.error(f"Test suite setup failed: {e}")
            return False
        
        finally:
            # Cleanup
            await self.cleanup_test_data()
            await self.cleanup_connection()
        
        # Print results summary
        logger.info("\n" + "=" * 60)
        logger.info("TEST RESULTS SUMMARY")
        logger.info("=" * 60)
        
        passed_count = 0
        total_count = len(test_results)
        
        for test_name, result in test_results.items():
            status_symbol = "✓" if result == "PASSED" else "✗"
            logger.info(f"{status_symbol} {test_name}: {result}")
            if result == "PASSED":
                passed_count += 1
        
        logger.info("=" * 60)
        logger.info(f"TOTAL: {passed_count}/{total_count} tests passed")
        
        if passed_count == total_count:
            logger.info("🎉 ALL TESTS PASSED - DATABASE READY FOR ADNOC DEPLOYMENT!")
            return True
        else:
            logger.error("❌ SOME TESTS FAILED - DATABASE NEEDS FIXES BEFORE DEPLOYMENT")
            return False

async def main():
    """Main test runner"""
    test_suite = DatabaseIntegrationTests()
    success = await test_suite.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    import sys
    exit_code = asyncio.run(main())
    sys.exit(exit_code)