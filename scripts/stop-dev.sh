#!/bin/bash

# Digital Twin Platform - Development Stop Script

echo "🛑 Stopping Digital Twin Platform Development Environment..."

# Stop all services
docker-compose down

echo "✅ All services stopped."

# Option to remove volumes (data)
read -p "🗑️  Do you want to remove all data volumes? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧹 Removing volumes..."
    docker-compose down -v
    docker volume prune -f
    echo "✅ Volumes removed."
fi

echo "👋 Digital Twin Platform stopped."