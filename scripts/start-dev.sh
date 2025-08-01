#!/bin/bash

# Digital Twin Platform - Development Startup Script

echo "🚀 Starting Digital Twin Platform Development Environment..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install docker-compose first."
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📋 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created. Please review and modify if needed."
fi

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p logs
mkdir -p data/postgres
mkdir -p data/redis
mkdir -p data/nifi

# Build and start services
echo "🏗️  Building and starting services..."
docker-compose up --build -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 30

# Check service health
echo "🔍 Checking service health..."

# Check PostgreSQL
echo -n "PostgreSQL: "
if docker-compose exec -T postgres pg_isready -U dtuser > /dev/null 2>&1; then
    echo "✅ Ready"
else
    echo "❌ Not ready"
fi

# Check Redis
echo -n "Redis: "
if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
    echo "✅ Ready"
else
    echo "❌ Not ready"
fi

# Check API Gateway
echo -n "API Gateway: "
if curl -f http://localhost:8000/health > /dev/null 2>&1; then
    echo "✅ Ready"
else
    echo "❌ Not ready"
fi

# Check Frontend
echo -n "Frontend: "
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Ready"
else
    echo "❌ Not ready"
fi

echo ""
echo "🎉 Digital Twin Platform is starting up!"
echo ""
echo "📊 Access URLs:"
echo "   Frontend:     http://localhost:3000"
echo "   API Gateway:  http://localhost:8000"
echo "   API Docs:     http://localhost:8000/docs"
echo "   NiFi UI:      http://localhost:9090"
echo "   Grafana:      http://localhost:3001"
echo ""
echo "👤 Demo Login Credentials:"
echo "   Admin:        admin / admin123"
echo "   Plant Mgr:    plant_manager / plant123"
echo "   Operations:   operations / ops123"
echo ""
echo "📝 To view logs: ./scripts/logs.sh"
echo "🔄 To restart:   ./scripts/restart.sh"
echo "🛑 To stop:      ./scripts/stop-dev.sh"