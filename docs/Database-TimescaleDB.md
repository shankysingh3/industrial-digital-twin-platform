# TimescaleDB Database Architecture

## 🗄️ Database Overview

The Digital Twin Platform uses **PostgreSQL 14** with the **TimescaleDB extension** for optimized time-series data storage and analytics. This combination provides enterprise-grade reliability with specialized time-series capabilities essential for IoT and industrial monitoring.

### 🎯 Why TimescaleDB?

**TimescaleDB** is a time-series database built on PostgreSQL that provides:

1. **Automatic Partitioning** - Data is automatically partitioned by time intervals
2. **SQL Compatibility** - Full PostgreSQL SQL support with time-series functions
3. **Compression** - Up to 95% compression for historical data
4. **Continuous Aggregates** - Real-time pre-computed analytics
5. **Horizontal Scaling** - Multi-node deployment capability
6. **Enterprise Features** - Backup, monitoring, and high availability

## 📊 Database Schema Architecture

### **Core Tables (24 Tables Total)**

#### **1. Assets Table - Asset Hierarchy Management**
```sql
CREATE TABLE assets (
    asset_id VARCHAR(64) PRIMARY KEY,
    asset_name VARCHAR(128) NOT NULL,
    asset_type VARCHAR(32) NOT NULL,
    parent_asset_id VARCHAR(64) REFERENCES assets(asset_id),
    hierarchy_level INTEGER CHECK (hierarchy_level BETWEEN 1 AND 9),
    location VARCHAR(200),
    status VARCHAR(32) DEFAULT 'Active',
    tenant_id VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

#### **2. Time Series Data - Core IoT Data Storage**
```sql
CREATE TABLE time_series_data (
    ts_id BIGSERIAL PRIMARY KEY,
    metric_id VARCHAR(64) NOT NULL,
    asset_id VARCHAR(64) NOT NULL REFERENCES assets(asset_id),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    value NUMERIC NOT NULL,
    unit VARCHAR(32),
    data_source VARCHAR(64),
    context_data JSONB,
    quality_score NUMERIC CHECK (quality_score BETWEEN 0 AND 1),
    tenant_id VARCHAR(50) NOT NULL
);

-- Convert to TimescaleDB Hypertable
SELECT create_hypertable('time_series_data', 'timestamp', chunk_time_interval => INTERVAL '1 day');
```

#### **3. Configuration Tables - Platform Configuration**
```sql
-- Hierarchy Definitions
CREATE TABLE hierarchy_definitions (
    id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    level_number INTEGER NOT NULL,
    level_name VARCHAR(100) NOT NULL,
    level_code VARCHAR(20) NOT NULL,
    level_description TEXT,
    is_required BOOLEAN DEFAULT false
);

-- Metric Definitions
CREATE TABLE metric_definitions (
    metric_id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    metric_code VARCHAR(50) UNIQUE NOT NULL,
    metric_name VARCHAR(100) NOT NULL,
    metric_category VARCHAR(50),
    unit VARCHAR(20),
    data_type VARCHAR(20) DEFAULT 'NUMERIC',
    use_case VARCHAR(100)
);

-- Rule Templates
CREATE TABLE rule_templates (
    template_id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(50) NOT NULL,
    template_name VARCHAR(100) NOT NULL,
    template_category VARCHAR(50),
    rule_type VARCHAR(50),
    template_description TEXT,
    rule_logic JSONB
);
```

## ⚡ TimescaleDB Benefits in Detail

### **1. Automatic Time-based Partitioning**

**Traditional Database Problem:**
- Large time-series tables become slow
- Queries scan entire table even for recent data
- Index maintenance becomes expensive

**TimescaleDB Solution:**
```sql
-- Automatic partitioning by time chunks
SELECT create_hypertable('time_series_data', 'timestamp', chunk_time_interval => INTERVAL '1 day');

-- Each day's data stored in separate chunk
-- Queries automatically route to relevant chunks only
-- Old chunks can be compressed or dropped
```

**Benefits:**
- ⚡ **Fast Queries** - Only relevant time chunks are scanned
- 🗂️ **Efficient Storage** - Old data automatically compressed
- 🔧 **Easy Maintenance** - Drop old chunks without affecting performance

### **2. Specialized Time-Series Functions**

```sql
-- Time-bucketed aggregations
SELECT time_bucket('1 hour', timestamp) AS hour,
       asset_id,
       AVG(value) as avg_value,
       MAX(value) as max_value
FROM time_series_data 
WHERE timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY hour, asset_id
ORDER BY hour;

-- Gap filling for missing data points
SELECT time_bucket_gapfill('15 minutes', timestamp) AS bucket,
       asset_id,
       interpolate(AVG(value)) AS interpolated_value
FROM time_series_data
WHERE timestamp >= NOW() - INTERVAL '6 hours'
GROUP BY bucket, asset_id;

-- First/Last value functions
SELECT asset_id,
       first(value, timestamp) AS first_reading,
       last(value, timestamp) AS latest_reading
FROM time_series_data
WHERE timestamp >= NOW() - INTERVAL '1 day'
GROUP BY asset_id;
```

### **3. Continuous Aggregates - Real-time Analytics**

```sql
-- Create continuous aggregate for hourly averages
CREATE MATERIALIZED VIEW hourly_asset_averages
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', timestamp) AS bucket,
       asset_id,
       AVG(value) as avg_value,
       COUNT(*) as reading_count
FROM time_series_data
GROUP BY bucket, asset_id;

-- Refresh policy for real-time updates
SELECT add_continuous_aggregate_policy('hourly_asset_averages',
    start_offset => INTERVAL '3 hours',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour');
```

**Benefits:**
- 📊 **Real-time Analytics** - Pre-computed aggregations update automatically
- ⚡ **Fast Dashboard Queries** - No need to recalculate on each request
- 💾 **Storage Efficient** - Aggregated data takes less space

### **4. Data Compression**

```sql
-- Enable compression for chunks older than 7 days
SELECT add_compression_policy('time_series_data', INTERVAL '7 days');

-- Manual compression
SELECT compress_chunk(chunk) FROM show_chunks('time_series_data') 
WHERE range_end < NOW() - INTERVAL '7 days';
```

**Compression Results:**
- 📉 **95% Size Reduction** for numerical time-series data
- 🚀 **Faster Queries** on compressed data
- 💰 **Cost Savings** on storage

## 🏗️ Database Configuration

### **Connection Configuration**
```yaml
# docker-compose.yml
postgres:
  image: timescale/timescaledb:latest-pg14
  environment:
    POSTGRES_DB: digital_twin
    POSTGRES_USER: dtuser
    POSTGRES_PASSWORD: dtpassword
    TIMESCALEDB_TELEMETRY: 'off'
  ports:
    - "5433:5432"
```

### **Performance Tuning**
```sql
-- PostgreSQL.conf optimizations for time-series workload
shared_buffers = '256MB'                    # Cache frequently accessed data
work_mem = '32MB'                          # Memory for sorting/aggregation
maintenance_work_mem = '128MB'              # Memory for maintenance operations
effective_cache_size = '1GB'               # OS page cache estimate
random_page_cost = 1.1                     # SSD optimization
timescaledb.max_background_workers = 8     # Background job workers
```

### **Backup Strategy**
```bash
# Regular PostgreSQL backup
pg_dump -h localhost -p 5433 -U dtuser digital_twin > backup.sql

# TimescaleDB-specific backup
pg_dump -h localhost -p 5433 -U dtuser --schema-only digital_twin > schema.sql
pg_dump -h localhost -p 5433 -U dtuser --data-only digital_twin > data.sql
```

## 📈 Query Performance Optimization

### **1. Indexing Strategy**
```sql
-- Time-based index (automatic with hypertables)
CREATE INDEX ON time_series_data (timestamp DESC);

-- Asset-based queries
CREATE INDEX ON time_series_data (asset_id, timestamp DESC);

-- Metric-based queries  
CREATE INDEX ON time_series_data (metric_id, timestamp DESC);

-- Multi-column index for complex queries
CREATE INDEX ON time_series_data (asset_id, metric_id, timestamp DESC);
```

### **2. Query Optimization Examples**

**❌ Slow Query:**
```sql
-- Scans entire table
SELECT AVG(value) FROM time_series_data WHERE asset_id = 'PUMP_001';
```

**✅ Fast Query:**
```sql
-- Uses time-based partitioning
SELECT AVG(value) FROM time_series_data 
WHERE asset_id = 'PUMP_001' 
  AND timestamp >= NOW() - INTERVAL '24 hours';
```

### **3. Monitoring Query Performance**
```sql
-- Enable query timing
\timing on

-- Analyze query execution plan
EXPLAIN (ANALYZE, BUFFERS) 
SELECT asset_id, AVG(value) 
FROM time_series_data 
WHERE timestamp >= NOW() - INTERVAL '1 hour'
GROUP BY asset_id;
```

## 🚨 Troubleshooting Common Issues

### **1. Slow Insert Performance**
```sql
-- Check chunk intervals
SELECT chunk_name, range_start, range_end 
FROM timescaledb_information.chunks 
WHERE hypertable_name = 'time_series_data';

-- Adjust chunk interval if needed
SELECT set_chunk_time_interval('time_series_data', INTERVAL '6 hours');
```

### **2. High Memory Usage**
```sql
-- Check background job activity
SELECT * FROM timescaledb_information.jobs;

-- Disable automatic policies temporarily
SELECT remove_compression_policy('time_series_data');
```

### **3. Connection Issues**
```bash
# Check PostgreSQL status
docker exec dt_postgres pg_isready -U dtuser

# Check TimescaleDB extension
docker exec -it dt_postgres psql -U dtuser -d digital_twin -c "SELECT * FROM pg_extension WHERE extname = 'timescaledb';"

# Check database connections
docker exec -it dt_postgres psql -U dtuser -d digital_twin -c "SELECT count(*) FROM pg_stat_activity;"
```

### **4. Disk Space Issues**
```sql
-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Compress old chunks manually
SELECT compress_chunk(chunk) FROM show_chunks('time_series_data') 
WHERE range_end < NOW() - INTERVAL '30 days';
```

## 🔧 Maintenance Tasks

### **Daily Maintenance**
```sql
-- Update table statistics
ANALYZE time_series_data;

-- Check chunk status
SELECT chunk_name, compression_status, uncompressed_heap_size, compressed_heap_size
FROM timescaledb_information.chunks
WHERE hypertable_name = 'time_series_data';
```

### **Weekly Maintenance**
```sql
-- Vacuum to reclaim space
VACUUM ANALYZE time_series_data;

-- Check continuous aggregate refresh
SELECT view_name, last_run_started_at, last_run_status 
FROM timescaledb_information.continuous_aggregate_stats;
```

### **Monthly Maintenance**
```sql
-- Review and adjust retention policies
SELECT * FROM timescaledb_information.drop_chunks_policies;

-- Update compression policies based on data patterns
SELECT * FROM timescaledb_information.compression_settings;
```

## 📊 Business Intelligence Queries

### **Oil & Gas Specific Analytics**
```sql
-- Emissions monitoring over time
SELECT 
  time_bucket('1 hour', timestamp) AS hour,
  asset_id,
  AVG(CASE WHEN metric_id = 'CO2_EMISSIONS' THEN value END) as avg_co2,
  AVG(CASE WHEN metric_id = 'CH4_EMISSIONS' THEN value END) as avg_ch4
FROM time_series_data 
WHERE timestamp >= NOW() - INTERVAL '24 hours'
  AND metric_id IN ('CO2_EMISSIONS', 'CH4_EMISSIONS')
GROUP BY hour, asset_id
ORDER BY hour;

-- Equipment efficiency trends
SELECT 
  a.asset_name,
  time_bucket('1 day', t.timestamp) AS day,
  AVG(t.value) as daily_efficiency
FROM time_series_data t
JOIN assets a ON t.asset_id = a.asset_id
WHERE t.metric_id = 'EFFICIENCY'
  AND t.timestamp >= NOW() - INTERVAL '30 days'
GROUP BY a.asset_name, day
ORDER BY day, a.asset_name;
```

---

**Database Version**: PostgreSQL 14 + TimescaleDB 2.13  
**Recommended Hardware**: 16GB RAM, SSD storage, 4+ CPU cores  
**Backup Schedule**: Daily incremental, Weekly full backup