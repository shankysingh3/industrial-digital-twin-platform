#!/bin/bash

# Digital Twin Platform - Restart Services Script

echo "🔄 Restarting Digital Twin Platform Services..."

# Check if a specific service is provided
if [ "$1" ]; then
    echo "Restarting service: $1"
    docker-compose restart "$1"
    echo "✅ Service $1 restarted."
else
    echo "Restarting all services..."
    docker-compose restart
    echo "✅ All services restarted."
fi

# Wait a moment for services to stabilize
sleep 5

# Show status
echo ""
echo "📊 Service Status:"
docker-compose ps