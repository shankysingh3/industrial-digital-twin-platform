-- Digital Twin Platform Database Initialization
-- This script sets up the basic database configuration and extensions

-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- Enable other useful extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create database user for application
DO
$do$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'dtapp') THEN
      CREATE ROLE dtapp LOGIN PASSWORD 'dtapp_password';
   END IF;
END
$do$;

-- Grant necessary permissions
GRANT CONNECT ON DATABASE digital_twin TO dtapp;
GRANT USAGE ON SCHEMA public TO dtapp;
GRANT CREATE ON SCHEMA public TO dtapp;

-- Set up database configuration
ALTER DATABASE digital_twin SET timezone TO 'UTC';

-- Create a function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create a function to generate UUID if not provided
CREATE OR REPLACE FUNCTION generate_uuid_if_null()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.id IS NULL THEN
        NEW.id = uuid_generate_v4();
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create a function for soft delete
CREATE OR REPLACE FUNCTION soft_delete()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        UPDATE pg_class SET deleted_at = CURRENT_TIMESTAMP 
        WHERE oid = TG_RELID AND OLD.deleted_at IS NULL;
        RETURN NULL;
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Log initialization completion
INSERT INTO pg_stat_statements_reset();
SELECT 'Database initialized successfully' as status;