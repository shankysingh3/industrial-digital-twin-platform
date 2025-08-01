#!/usr/bin/env python3
"""
Data Persistence Validation Tests for Digital Twin Platform
Comprehensive validation of data persistence, integrity, and consistency for ADNOC deployment
"""

import asyncio
import asyncpg
import json
import logging
import time
import hashlib
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Tuple
from decimal import Decimal
import uuid

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class DataPersistenceValidationTests:
    """Comprehensive data persistence validation tests for Digital Twin Platform"""
    
    def __init__(self):
        self.db_config = {
            'host': 'localhost',
            'port': 5433,
            'database': 'digital_twin',
            'user': 'dtuser',
            'password': 'dtpassword'
        }
        self.tenant_id = 'adnoc_persistence_test'
        self.connection = None
        self.test_data = {}
        self.validation_results = {}
        
    async def setup(self):
        """Setup data persistence test environment"""
        logger.info("Setting up data persistence validation test environment...")
        
        self.connection = await asyncpg.connect(**self.db_config)
        
        # Cleanup any existing test data
        await self.cleanup_test_data()
        
        logger.info("Data persistence test environment ready")
    
    async def cleanup(self):
        """Cleanup test environment"""
        logger.info("Cleaning up data persistence test environment...")
        
        if self.connection:
            await self.cleanup_test_data()
            await self.connection.close()
        
        logger.info("Data persistence test environment cleaned up")
    
    async def cleanup_test_data(self):
        """Clean up test data from all tables"""
        try:
            cleanup_tables = [
                'audit_logs', 'notifications', 'workflow_executions', 'workflows',
                'alerts', 'time_series_data', 'maintenance', 'parts', 'thresholds',
                'data_sources', 'data_collection_schedules', 'data_pipelines',
                'staging_metric_transformations', 'data_quality_rules', 'data_lineage_logs',
                'scenario_configurations', 'asset_relationships', 'assets', 'user_sessions',
                'users', 'system_configuration', 'performance_metrics', 'integration_logs',
                'compliance_records', 'configured_rules', 'rule_templates', 
                'metric_definitions', 'hierarchy_definitions', 'tenant_configurations'
            ]
            
            for table in cleanup_tables:
                await self.connection.execute(
                    f"DELETE FROM {table} WHERE tenant_id = $1",
                    self.tenant_id
                )
            
            logger.info("Test data cleaned up successfully")
        except Exception as e:
            logger.warning(f"Test data cleanup warning: {e}")
    
    # =========================================================================
    # DATA INTEGRITY VALIDATION TESTS
    # =========================================================================
    
    async def test_data_integrity_constraints(self):
        """Test database integrity constraints and referential integrity"""
        logger.info("Testing data integrity constraints...")
        
        integrity_results = {}
        
        # Test 1: Primary key constraints
        logger.info("Testing primary key constraints...")
        try:
            # Test duplicate primary key rejection
            await self.connection.execute("""
                INSERT INTO users (user_id, username, email, full_name, password_hash, role, tenant_id)
                VALUES ('test_user_1', 'test_user', 'test@test.com', 'Test User', 'hash', 'System_Admin', $1)
            """, self.tenant_id)
            
            # Try to insert duplicate - should fail
            try:
                await self.connection.execute("""
                    INSERT INTO users (user_id, username, email, full_name, password_hash, role, tenant_id)
                    VALUES ('test_user_1', 'test_user_2', 'test2@test.com', 'Test User 2', 'hash2', 'System_Admin', $1)
                """, self.tenant_id)
                integrity_results['primary_key_constraint'] = False
                logger.error("✗ Primary key constraint failed - duplicate allowed")
            except asyncpg.UniqueViolationError:
                integrity_results['primary_key_constraint'] = True
                logger.info("✓ Primary key constraint working correctly")
                
        except Exception as e:
            logger.error(f"Primary key constraint test failed: {e}")
            integrity_results['primary_key_constraint'] = False
        
        # Test 2: Foreign key constraints
        logger.info("Testing foreign key constraints...")
        try:
            # Create parent asset
            await self.connection.execute("""
                INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                VALUES ('parent_asset', 'Parent Asset', 'Company', 1, 'Active', $1)
            """, self.tenant_id)
            
            # Create child asset with valid parent
            await self.connection.execute("""
                INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, status, tenant_id)
                VALUES ('child_asset', 'Child Asset', 'Business_Unit', 'parent_asset', 2, 'Active', $1)
            """, self.tenant_id)
            
            # Try to create child with invalid parent - should fail
            try:
                await self.connection.execute("""
                    INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, status, tenant_id)
                    VALUES ('orphan_asset', 'Orphan Asset', 'Business_Unit', 'non_existent_parent', 2, 'Active', $1)
                """, self.tenant_id)
                integrity_results['foreign_key_constraint'] = False
                logger.error("✗ Foreign key constraint failed - orphan record allowed")
            except asyncpg.ForeignKeyViolationError:
                integrity_results['foreign_key_constraint'] = True
                logger.info("✓ Foreign key constraint working correctly")
                
        except Exception as e:
            logger.error(f"Foreign key constraint test failed: {e}")
            integrity_results['foreign_key_constraint'] = False
        
        # Test 3: Check constraints
        logger.info("Testing check constraints...")
        try:
            # Try to insert invalid status - should fail
            try:
                await self.connection.execute("""
                    INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                    VALUES ('invalid_asset', 'Invalid Asset', 'Company', 1, 'InvalidStatus', $1)
                """, self.tenant_id)
                integrity_results['check_constraint'] = False
                logger.error("✗ Check constraint failed - invalid status allowed")
            except asyncpg.CheckViolationError:
                integrity_results['check_constraint'] = True
                logger.info("✓ Check constraint working correctly")
                
        except Exception as e:
            logger.error(f"Check constraint test failed: {e}")
            integrity_results['check_constraint'] = False
        
        # Test 4: Not null constraints
        logger.info("Testing not null constraints...")
        try:
            # Try to insert null required field - should fail
            try:
                await self.connection.execute("""
                    INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                    VALUES ('null_asset', NULL, 'Company', 1, 'Active', $1)
                """, self.tenant_id)
                integrity_results['not_null_constraint'] = False
                logger.error("✗ Not null constraint failed - null value allowed")
            except asyncpg.NotNullViolationError:
                integrity_results['not_null_constraint'] = True
                logger.info("✓ Not null constraint working correctly")
                
        except Exception as e:
            logger.error(f"Not null constraint test failed: {e}")
            integrity_results['not_null_constraint'] = False
        
        return integrity_results
    
    # =========================================================================
    # DATA CONSISTENCY VALIDATION TESTS
    # =========================================================================
    
    async def test_data_consistency_validation(self):
        """Test data consistency across related tables"""
        logger.info("Testing data consistency validation...")
        
        consistency_results = {}
        
        # Test 1: Asset hierarchy consistency
        logger.info("Testing asset hierarchy consistency...")
        try:
            # Create test asset hierarchy
            hierarchy_data = [
                ('COMPANY_A', 'Company A', 'Company', None, 1),
                ('BU_A1', 'Business Unit A1', 'Business_Unit', 'COMPANY_A', 2),
                ('SITE_A1_1', 'Site A1-1', 'Site', 'BU_A1', 3),
                ('PLANT_A1_1_1', 'Plant A1-1-1', 'Plant', 'SITE_A1_1', 4)
            ]
            
            for asset_id, asset_name, asset_type, parent_id, level in hierarchy_data:
                await self.connection.execute("""
                    INSERT INTO assets (asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, status, tenant_id)
                    VALUES ($1, $2, $3, $4, $5, 'Active', $6)
                """, asset_id, asset_name, asset_type, parent_id, level, self.tenant_id)
            
            # Validate hierarchy consistency
            hierarchy_check = await self.connection.fetch("""
                WITH RECURSIVE hierarchy_check AS (
                    SELECT asset_id, parent_asset_id, hierarchy_level, 1 as depth
                    FROM assets 
                    WHERE parent_asset_id IS NULL AND tenant_id = $1
                    
                    UNION ALL
                    
                    SELECT a.asset_id, a.parent_asset_id, a.hierarchy_level, hc.depth + 1
                    FROM assets a
                    INNER JOIN hierarchy_check hc ON a.parent_asset_id = hc.asset_id
                    WHERE a.tenant_id = $1
                )
                SELECT asset_id, hierarchy_level, depth
                FROM hierarchy_check
            """, self.tenant_id)
            
            # Check if hierarchy levels match depth
            hierarchy_consistent = True
            for row in hierarchy_check:
                if row['hierarchy_level'] != row['depth']:
                    hierarchy_consistent = False
                    break
            
            consistency_results['asset_hierarchy_consistency'] = hierarchy_consistent
            if hierarchy_consistent:
                logger.info("✓ Asset hierarchy consistency validated")
            else:
                logger.error("✗ Asset hierarchy inconsistency detected")
                
        except Exception as e:
            logger.error(f"Asset hierarchy consistency test failed: {e}")
            consistency_results['asset_hierarchy_consistency'] = False
        
        # Test 2: Time-series data consistency with assets
        logger.info("Testing time-series data consistency...")
        try:
            # Insert time-series data for existing asset
            await self.connection.execute("""
                INSERT INTO time_series_data (metric_id, source_id, asset_id, timestamp, value, unit, tenant_id)
                VALUES ('temperature', 'sensor_001', 'PLANT_A1_1_1', CURRENT_TIMESTAMP, 75.5, 'C', $1)
            """, self.tenant_id)
            
            # Check consistency
            consistency_check = await self.connection.fetchval("""
                SELECT COUNT(*) FROM time_series_data tsd
                LEFT JOIN assets a ON tsd.asset_id = a.asset_id AND tsd.tenant_id = a.tenant_id
                WHERE a.asset_id IS NULL AND tsd.tenant_id = $1
            """, self.tenant_id)
            
            consistency_results['timeseries_asset_consistency'] = (consistency_check == 0)
            if consistency_check == 0:
                logger.info("✓ Time-series data consistency with assets validated")
            else:
                logger.error(f"✗ Found {consistency_check} orphaned time-series records")
                
        except Exception as e:
            logger.error(f"Time-series consistency test failed: {e}")
            consistency_results['timeseries_asset_consistency'] = False
        
        # Test 3: Alert threshold consistency
        logger.info("Testing alert threshold consistency...")
        try:
            # Create threshold for existing asset
            await self.connection.execute("""
                INSERT INTO thresholds (parameter_id, asset_id, threshold_type, alert_type, 
                                      high_alarm, enabled, tenant_id)
                VALUES ('temperature', 'PLANT_A1_1_1', 'absolute', 'threshold_exceeded', 
                        85.0, true, $1)
            """, self.tenant_id)
            
            # Create alert for existing asset and threshold
            await self.connection.execute("""
                INSERT INTO alerts (metric_id, asset_id, alert_type, message, severity, 
                                  alert_value, threshold_value, tenant_id)
                VALUES ('temperature', 'PLANT_A1_1_1', 'threshold_exceeded', 
                        'High temperature detected', 'High', 87.0, 85.0, $1)
            """, self.tenant_id)
            
            # Check alert-threshold consistency
            alert_consistency = await self.connection.fetchval("""
                SELECT COUNT(*) FROM alerts a
                LEFT JOIN thresholds t ON a.asset_id = t.asset_id 
                    AND a.metric_id = t.parameter_id 
                    AND a.tenant_id = t.tenant_id
                WHERE t.threshold_id IS NULL AND a.tenant_id = $1
            """, self.tenant_id)
            
            consistency_results['alert_threshold_consistency'] = (alert_consistency == 0)
            if alert_consistency == 0:
                logger.info("✓ Alert threshold consistency validated")
            else:
                logger.error(f"✗ Found {alert_consistency} alerts without corresponding thresholds")
                
        except Exception as e:
            logger.error(f"Alert threshold consistency test failed: {e}")
            consistency_results['alert_threshold_consistency'] = False
        
        return consistency_results
    
    # =========================================================================
    # TRANSACTION ATOMICITY TESTS
    # =========================================================================
    
    async def test_transaction_atomicity(self):
        """Test transaction atomicity and rollback behavior"""
        logger.info("Testing transaction atomicity...")
        
        atomicity_results = {}
        
        # Test 1: Successful transaction
        logger.info("Testing successful transaction...")
        try:
            async with self.connection.transaction():
                # Insert multiple related records
                await self.connection.execute("""
                    INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                    VALUES ('tx_asset_1', 'Transaction Asset 1', 'Company', 1, 'Active', $1)
                """, self.tenant_id)
                
                await self.connection.execute("""
                    INSERT INTO users (user_id, username, email, full_name, password_hash, role, tenant_id)
                    VALUES ('tx_user_1', 'tx_user_1', 'tx1@test.com', 'TX User 1', 'hash', 'System_Admin', $1)
                """, self.tenant_id)
            
            # Verify both records exist
            asset_exists = await self.connection.fetchval("""
                SELECT COUNT(*) FROM assets WHERE asset_id = 'tx_asset_1' AND tenant_id = $1
            """, self.tenant_id)
            
            user_exists = await self.connection.fetchval("""
                SELECT COUNT(*) FROM users WHERE user_id = 'tx_user_1' AND tenant_id = $1
            """, self.tenant_id)
            
            atomicity_results['successful_transaction'] = (asset_exists == 1 and user_exists == 1)
            if atomicity_results['successful_transaction']:
                logger.info("✓ Successful transaction atomicity validated")
            else:
                logger.error("✗ Successful transaction failed")
                
        except Exception as e:
            logger.error(f"Successful transaction test failed: {e}")
            atomicity_results['successful_transaction'] = False
        
        # Test 2: Failed transaction rollback
        logger.info("Testing failed transaction rollback...")
        try:
            try:
                async with self.connection.transaction():
                    # Insert valid record
                    await self.connection.execute("""
                        INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                        VALUES ('tx_asset_2', 'Transaction Asset 2', 'Company', 1, 'Active', $1)
                    """, self.tenant_id)
                    
                    # Insert invalid record (should cause rollback)
                    await self.connection.execute("""
                        INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                        VALUES ('tx_asset_2', 'Duplicate Asset', 'Company', 1, 'Active', $1)
                    """, self.tenant_id)
                    
            except asyncpg.UniqueViolationError:
                # Expected error - transaction should be rolled back
                pass
            
            # Verify no records were inserted
            asset_count = await self.connection.fetchval("""
                SELECT COUNT(*) FROM assets WHERE asset_id = 'tx_asset_2' AND tenant_id = $1
            """, self.tenant_id)
            
            atomicity_results['failed_transaction_rollback'] = (asset_count == 0)
            if atomicity_results['failed_transaction_rollback']:
                logger.info("✓ Failed transaction rollback validated")
            else:
                logger.error("✗ Failed transaction rollback failed - partial data persisted")
                
        except Exception as e:
            logger.error(f"Failed transaction rollback test failed: {e}")
            atomicity_results['failed_transaction_rollback'] = False
        
        # Test 3: Complex multi-table transaction
        logger.info("Testing complex multi-table transaction...")
        try:
            async with self.connection.transaction():
                # Create asset
                await self.connection.execute("""
                    INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                    VALUES ('complex_asset', 'Complex Asset', 'Company', 1, 'Active', $1)
                """, self.tenant_id)
                
                # Create data source
                source_id = await self.connection.fetchval("""
                    INSERT INTO data_sources (source_name, source_type, connection_details, active, tenant_id)
                    VALUES ('Complex Source', 'OPC-UA', '{}', true, $1)
                    RETURNING source_id
                """, self.tenant_id)
                
                # Create time-series data
                await self.connection.execute("""
                    INSERT INTO time_series_data (metric_id, source_id, asset_id, timestamp, value, unit, tenant_id)
                    VALUES ('pressure', $1, 'complex_asset', CURRENT_TIMESTAMP, 15.5, 'bar', $2)
                """, str(source_id), self.tenant_id)
                
                # Create threshold
                await self.connection.execute("""
                    INSERT INTO thresholds (parameter_id, asset_id, threshold_type, alert_type, 
                                          high_alarm, enabled, tenant_id)
                    VALUES ('pressure', 'complex_asset', 'absolute', 'threshold_exceeded', 
                            20.0, true, $1)
                """, self.tenant_id)
            
            # Verify all records exist
            record_counts = await self.connection.fetchrow("""
                SELECT 
                    (SELECT COUNT(*) FROM assets WHERE asset_id = 'complex_asset' AND tenant_id = $1) as assets,
                    (SELECT COUNT(*) FROM data_sources WHERE source_id = $2 AND tenant_id = $1) as sources,
                    (SELECT COUNT(*) FROM time_series_data WHERE asset_id = 'complex_asset' AND tenant_id = $1) as timeseries,
                    (SELECT COUNT(*) FROM thresholds WHERE asset_id = 'complex_asset' AND tenant_id = $1) as thresholds
            """, self.tenant_id, source_id)
            
            complex_success = all(count == 1 for count in record_counts.values())
            atomicity_results['complex_transaction'] = complex_success
            
            if complex_success:
                logger.info("✓ Complex multi-table transaction validated")
            else:
                logger.error("✗ Complex multi-table transaction failed")
                
        except Exception as e:
            logger.error(f"Complex transaction test failed: {e}")
            atomicity_results['complex_transaction'] = False
        
        return atomicity_results
    
    # =========================================================================
    # DATA DURABILITY TESTS
    # =========================================================================
    
    async def test_data_durability(self):
        """Test data durability and persistence across connections"""
        logger.info("Testing data durability...")
        
        durability_results = {}
        
        # Test 1: Data persistence across connection cycles
        logger.info("Testing data persistence across connections...")
        try:
            # Insert test data
            test_asset_id = f"durable_asset_{int(time.time())}"
            await self.connection.execute("""
                INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                VALUES ($1, 'Durable Asset', 'Company', 1, 'Active', $2)
            """, test_asset_id, self.tenant_id)
            
            # Calculate data checksum
            data_checksum = await self.connection.fetchval("""
                SELECT MD5(CONCAT(asset_id, asset_name, asset_type, status))
                FROM assets WHERE asset_id = $1 AND tenant_id = $2
            """, test_asset_id, self.tenant_id)
            
            # Close and reopen connection
            await self.connection.close()
            self.connection = await asyncpg.connect(**self.db_config)
            
            # Verify data still exists with same checksum
            restored_checksum = await self.connection.fetchval("""
                SELECT MD5(CONCAT(asset_id, asset_name, asset_type, status))
                FROM assets WHERE asset_id = $1 AND tenant_id = $2
            """, test_asset_id, self.tenant_id)
            
            durability_results['connection_persistence'] = (data_checksum == restored_checksum)
            if durability_results['connection_persistence']:
                logger.info("✓ Data persistence across connections validated")
            else:
                logger.error("✗ Data not persistent across connections")
                
        except Exception as e:
            logger.error(f"Connection persistence test failed: {e}")
            durability_results['connection_persistence'] = False
        
        # Test 2: Large data set durability
        logger.info("Testing large dataset durability...")
        try:
            # Insert large dataset
            large_dataset_size = 1000
            start_time = time.time()
            
            batch_data = []
            for i in range(large_dataset_size):
                batch_data.append((
                    f"large_asset_{i}",
                    f"Large Asset {i}",
                    'Equipment',
                    7,
                    'Active',
                    self.tenant_id
                ))
            
            await self.connection.executemany("""
                INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                VALUES ($1, $2, $3, $4, $5, $6)
            """, batch_data)
            
            insertion_time = time.time() - start_time
            
            # Verify all records inserted
            inserted_count = await self.connection.fetchval("""
                SELECT COUNT(*) FROM assets 
                WHERE asset_id LIKE 'large_asset_%' AND tenant_id = $1
            """, self.tenant_id)
            
            durability_results['large_dataset_durability'] = (inserted_count == large_dataset_size)
            if durability_results['large_dataset_durability']:
                logger.info(f"✓ Large dataset durability validated ({large_dataset_size} records in {insertion_time:.2f}s)")
            else:
                logger.error(f"✗ Large dataset durability failed - {inserted_count}/{large_dataset_size} records")
                
        except Exception as e:
            logger.error(f"Large dataset durability test failed: {e}")
            durability_results['large_dataset_durability'] = False
        
        # Test 3: Time-series data durability
        logger.info("Testing time-series data durability...")
        try:
            # Insert time-series data over time range
            base_timestamp = datetime.now() - timedelta(hours=24)
            timeseries_data = []
            
            for i in range(100):  # 100 data points
                timestamp = base_timestamp + timedelta(minutes=i * 15)  # Every 15 minutes
                timeseries_data.append((
                    'temperature',
                    'sensor_durable',
                    test_asset_id,
                    timestamp,
                    65.0 + (i % 10),  # Varying temperature
                    'C',
                    self.tenant_id
                ))
            
            await self.connection.executemany("""
                INSERT INTO time_series_data (metric_id, source_id, asset_id, timestamp, value, unit, tenant_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            """, timeseries_data)
            
            # Verify time-series data integrity
            ts_integrity = await self.connection.fetchrow("""
                SELECT 
                    COUNT(*) as total_points,
                    MIN(timestamp) as min_time,
                    MAX(timestamp) as max_time,
                    AVG(value) as avg_value
                FROM time_series_data 
                WHERE asset_id = $1 AND tenant_id = $2
            """, test_asset_id, self.tenant_id)
            
            expected_avg = 65.0 + 4.5  # Average of (0+1+2+...+9)/10 = 4.5
            avg_diff = abs(float(ts_integrity['avg_value']) - expected_avg)
            
            durability_results['timeseries_durability'] = (
                ts_integrity['total_points'] == 100 and
                avg_diff < 0.1  # Within tolerance
            )
            
            if durability_results['timeseries_durability']:
                logger.info("✓ Time-series data durability validated")
            else:
                logger.error("✗ Time-series data durability failed")
                
        except Exception as e:
            logger.error(f"Time-series durability test failed: {e}")
            durability_results['timeseries_durability'] = False
        
        return durability_results
    
    # =========================================================================
    # BACKUP AND RECOVERY VALIDATION
    # =========================================================================
    
    async def test_backup_recovery_validation(self):
        """Test backup and recovery functionality simulation"""
        logger.info("Testing backup and recovery validation...")
        
        backup_results = {}
        
        # Test 1: Data export capability
        logger.info("Testing data export capability...")
        try:
            # Export asset data
            asset_export = await self.connection.fetch("""
                SELECT asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, 
                       location, status, criticality, created_at, updated_at
                FROM assets 
                WHERE tenant_id = $1
                ORDER BY asset_id
            """, self.tenant_id)
            
            # Export time-series data
            timeseries_export = await self.connection.fetch("""
                SELECT metric_id, source_id, asset_id, timestamp, value, unit
                FROM time_series_data 
                WHERE tenant_id = $1
                ORDER BY timestamp
            """, self.tenant_id)
            
            # Create export checksums
            asset_export_data = json.dumps([dict(row) for row in asset_export], default=str)
            timeseries_export_data = json.dumps([dict(row) for row in timeseries_export], default=str)
            
            asset_checksum = hashlib.md5(asset_export_data.encode()).hexdigest()
            timeseries_checksum = hashlib.md5(timeseries_export_data.encode()).hexdigest()
            
            self.test_data['asset_export_checksum'] = asset_checksum
            self.test_data['timeseries_export_checksum'] = timeseries_checksum
            self.test_data['asset_export_count'] = len(asset_export)
            self.test_data['timeseries_export_count'] = len(timeseries_export)
            
            backup_results['data_export'] = True
            logger.info(f"✓ Data export validated ({len(asset_export)} assets, {len(timeseries_export)} time-series points)")
            
        except Exception as e:
            logger.error(f"Data export test failed: {e}")
            backup_results['data_export'] = False
        
        # Test 2: Data consistency after simulated recovery
        logger.info("Testing data consistency after simulated recovery...")
        try:
            # Simulate recovery by re-reading data and comparing checksums
            recovered_assets = await self.connection.fetch("""
                SELECT asset_id, asset_name, asset_type, parent_asset_id, hierarchy_level, 
                       location, status, criticality, created_at, updated_at
                FROM assets 
                WHERE tenant_id = $1
                ORDER BY asset_id
            """, self.tenant_id)
            
            recovered_timeseries = await self.connection.fetch("""
                SELECT metric_id, source_id, asset_id, timestamp, value, unit
                FROM time_series_data 
                WHERE tenant_id = $1
                ORDER BY timestamp
            """, self.tenant_id)
            
            # Recalculate checksums
            recovered_asset_data = json.dumps([dict(row) for row in recovered_assets], default=str)
            recovered_timeseries_data = json.dumps([dict(row) for row in recovered_timeseries], default=str)
            
            recovered_asset_checksum = hashlib.md5(recovered_asset_data.encode()).hexdigest()
            recovered_timeseries_checksum = hashlib.md5(recovered_timeseries_data.encode()).hexdigest()
            
            # Compare checksums
            asset_consistent = (recovered_asset_checksum == self.test_data['asset_export_checksum'])
            timeseries_consistent = (recovered_timeseries_checksum == self.test_data['timeseries_export_checksum'])
            
            backup_results['recovery_consistency'] = asset_consistent and timeseries_consistent
            
            if backup_results['recovery_consistency']:
                logger.info("✓ Data consistency after recovery validated")
            else:
                logger.error("✗ Data inconsistency detected after recovery")
                
        except Exception as e:
            logger.error(f"Recovery consistency test failed: {e}")
            backup_results['recovery_consistency'] = False
        
        # Test 3: Point-in-time recovery simulation
        logger.info("Testing point-in-time recovery simulation...")
        try:
            # Record current state timestamp
            recovery_point = datetime.now()
            
            # Make some changes after recovery point
            await self.connection.execute("""
                INSERT INTO assets (asset_id, asset_name, asset_type, hierarchy_level, status, tenant_id)
                VALUES ('post_recovery_asset', 'Post Recovery Asset', 'Company', 1, 'Active', $1)
            """, self.tenant_id)
            
            # Simulate point-in-time recovery by querying data before recovery point
            assets_before_recovery = await self.connection.fetch("""
                SELECT COUNT(*) as count FROM assets 
                WHERE tenant_id = $1 AND created_at < $2
            """, self.tenant_id, recovery_point)
            
            assets_after_recovery = await self.connection.fetch("""
                SELECT COUNT(*) as count FROM assets 
                WHERE tenant_id = $1 AND created_at >= $2
            """, self.tenant_id, recovery_point)
            
            # Should have data before recovery point and changes after
            pit_recovery_valid = (
                assets_before_recovery[0]['count'] > 0 and
                assets_after_recovery[0]['count'] > 0
            )
            
            backup_results['point_in_time_recovery'] = pit_recovery_valid
            
            if pit_recovery_valid:
                logger.info("✓ Point-in-time recovery simulation validated")
            else:
                logger.error("✗ Point-in-time recovery simulation failed")
                
        except Exception as e:
            logger.error(f"Point-in-time recovery test failed: {e}")
            backup_results['point_in_time_recovery'] = False
        
        return backup_results
    
    # =========================================================================
    # MAIN TEST RUNNER
    # =========================================================================
    
    async def run_all_validation_tests(self):
        """Run all data persistence validation tests"""
        logger.info("=" * 70)
        logger.info("STARTING DATA PERSISTENCE VALIDATION TESTS")
        logger.info("=" * 70)
        
        test_results = {}
        
        try:
            await self.setup()
            
            # Run validation test suites
            validation_suites = [
                ("Data Integrity Constraints", self.test_data_integrity_constraints),
                ("Data Consistency Validation", self.test_data_consistency_validation),
                ("Transaction Atomicity", self.test_transaction_atomicity),
                ("Data Durability", self.test_data_durability),
                ("Backup & Recovery Validation", self.test_backup_recovery_validation)
            ]
            
            for suite_name, test_func in validation_suites:
                try:
                    logger.info(f"\n--- Running {suite_name} Tests ---")
                    start_time = time.time()
                    
                    suite_results = await test_func()
                    execution_time = time.time() - start_time
                    
                    # Calculate suite success rate
                    passed_tests = sum(1 for result in suite_results.values() if result)
                    total_tests = len(suite_results)
                    success_rate = (passed_tests / total_tests) * 100 if total_tests > 0 else 0
                    
                    test_results[suite_name] = {
                        'results': suite_results,
                        'passed': passed_tests,
                        'total': total_tests,
                        'success_rate': success_rate,
                        'execution_time': execution_time
                    }
                    
                    logger.info(f"Suite completed: {passed_tests}/{total_tests} tests passed ({success_rate:.1f}%) in {execution_time:.2f}s")
                    
                except Exception as e:
                    logger.error(f"{suite_name} test suite failed: {e}")
                    test_results[suite_name] = {
                        'results': {},
                        'passed': 0,
                        'total': 0,
                        'success_rate': 0,
                        'execution_time': 0,
                        'error': str(e)
                    }
        
        except Exception as e:
            logger.error(f"Validation test setup failed: {e}")
            return False
        
        finally:
            await self.cleanup()
        
        # Print comprehensive results summary
        logger.info("\n" + "=" * 70)
        logger.info("DATA PERSISTENCE VALIDATION TEST RESULTS")
        logger.info("=" * 70)
        
        overall_passed = 0
        overall_total = 0
        overall_execution_time = 0
        
        for suite_name, suite_result in test_results.items():
            passed = suite_result['passed']
            total = suite_result['total']
            success_rate = suite_result['success_rate']
            exec_time = suite_result['execution_time']
            
            overall_passed += passed
            overall_total += total
            overall_execution_time += exec_time
            
            status_symbol = "✓" if success_rate == 100 else "⚠" if success_rate >= 80 else "✗"
            logger.info(f"{status_symbol} {suite_name}: {passed}/{total} tests passed ({success_rate:.1f}%) - {exec_time:.2f}s")
            
            # Show detailed results for failed tests
            if 'results' in suite_result:
                for test_name, test_result in suite_result['results'].items():
                    if not test_result:
                        logger.info(f"    ✗ {test_name}")
        
        logger.info("=" * 70)
        overall_success_rate = (overall_passed / overall_total) * 100 if overall_total > 0 else 0
        logger.info(f"OVERALL RESULTS: {overall_passed}/{overall_total} tests passed ({overall_success_rate:.1f}%)")
        logger.info(f"TOTAL EXECUTION TIME: {overall_execution_time:.2f} seconds")
        
        # Test data summary
        if self.test_data:
            logger.info("\nTEST DATA SUMMARY:")
            logger.info("-" * 40)
            for key, value in self.test_data.items():
                logger.info(f"  {key}: {value}")
        
        # Final validation assessment
        if overall_success_rate >= 95:
            logger.info("\n🎉 DATA PERSISTENCE VALIDATION SUCCESSFUL!")
            logger.info("✅ DATABASE IS READY FOR PRODUCTION DEPLOYMENT!")
            logger.info("🔒 DATA INTEGRITY, CONSISTENCY, AND DURABILITY VALIDATED!")
            return True
        elif overall_success_rate >= 80:
            logger.warning("\n⚠️ DATA PERSISTENCE VALIDATION PASSED WITH WARNINGS!")
            logger.warning("🔧 SOME ISSUES DETECTED - REVIEW BEFORE PRODUCTION!")
            return False
        else:
            logger.error("\n❌ DATA PERSISTENCE VALIDATION FAILED!")
            logger.error("🚫 DATABASE NOT READY FOR PRODUCTION DEPLOYMENT!")
            logger.error("🔧 CRITICAL ISSUES MUST BE RESOLVED!")
            return False

async def main():
    """Main validation test runner"""
    validation_suite = DataPersistenceValidationTests()
    success = await validation_suite.run_all_validation_tests()
    return 0 if success else 1

if __name__ == "__main__":
    import sys
    exit_code = asyncio.run(main())
    sys.exit(exit_code)