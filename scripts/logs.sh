#!/bin/bash

# Digital Twin Platform - View Logs Script

echo "📝 Digital Twin Platform - Service Logs"
echo ""

# Check if a service is specified
if [ "$1" ]; then
    echo "Showing logs for service: $1"
    docker-compose logs -f "$1"
else
    echo "Available services:"
    echo "  - postgres"
    echo "  - redis" 
    echo "  - kafka"
    echo "  - zookeeper"
    echo "  - nifi"
    echo "  - nginx"
    echo "  - api-gateway"
    echo "  - asset-service"
    echo "  - alert-service"
    echo "  - data-ingestion"
    echo "  - ml-service"
    echo "  - notification-service"
    echo "  - frontend"
    echo "  - grafana"
    echo "  - prometheus"
    echo ""
    echo "Usage: $0 [service-name]"
    echo "   or: $0 all (for all services)"
    echo ""
    
    if [ "$1" = "all" ]; then
        echo "Showing logs for all services..."
        docker-compose logs -f
    else
        echo "Showing recent logs for all services..."
        docker-compose logs --tail=50
    fi
fi