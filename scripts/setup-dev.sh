#!/bin/bash

# Digital Twin Platform - Development Environment Setup Script

echo "🔧 Setting up Digital Twin Platform Development Environment..."

# Make scripts executable
echo "📋 Making scripts executable..."
chmod +x scripts/*.sh

# Check system requirements
echo "🔍 Checking system requirements..."

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "   Visit: https://docs.docker.com/get-docker/"
    exit 1
else
    echo "✅ Docker found: $(docker --version)"
fi

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    echo "   Visit: https://docs.docker.com/compose/install/"
    exit 1
else
    echo "✅ Docker Compose found: $(docker-compose --version)"
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
else
    echo "✅ Docker is running"
fi

# Create environment file
if [ ! -f .env ]; then
    echo "📋 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created"
else
    echo "✅ .env file already exists"
fi

# Create necessary directories
echo "📁 Creating project directories..."
mkdir -p logs data/postgres data/redis data/nifi

# Set appropriate permissions
echo "🔐 Setting permissions..."
chmod 755 logs data
chmod 755 data/postgres data/redis data/nifi

# Pull required Docker images
echo "📥 Pulling Docker images..."
docker-compose pull

echo ""
echo "🎉 Development environment setup complete!"
echo ""
echo "🚀 To start the platform: ./scripts/start-dev.sh"
echo "📝 To view logs:          ./scripts/logs.sh"
echo "🔄 To restart services:   ./scripts/restart.sh"
echo "🛑 To stop everything:    ./scripts/stop-dev.sh"
echo ""
echo "📖 Read the README.md file for more information."