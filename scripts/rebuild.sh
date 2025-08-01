#!/bin/bash

# Digital Twin Platform - Rebuild and Restart Script

echo "🏗️  Rebuilding Digital Twin Platform Services..."

# Check if a specific service is provided
if [ "$1" ]; then
    echo "Rebuilding service: $1"
    docker-compose build --no-cache "$1"
    docker-compose up -d "$1"
    echo "✅ Service $1 rebuilt and restarted."
else
    echo "Rebuilding all services..."
    docker-compose build --no-cache
    docker-compose up -d
    echo "✅ All services rebuilt and restarted."
fi

# Wait for services to be ready
echo "⏳ Waiting for services to stabilize..."
sleep 10

# Show status
echo ""
echo "📊 Service Status:"
docker-compose ps