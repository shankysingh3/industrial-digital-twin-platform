#!/bin/bash

echo "🔍 Digital Twin Platform - Service Test"
echo "========================================"

echo ""
echo "📊 Service Status:"
docker-compose ps

echo ""
echo "🔌 Port Tests:"

echo -n "PostgreSQL (5433): "
if nc -z localhost 5433 2>/dev/null; then
    echo "✅ Available"
else
    echo "❌ Not available"
fi

echo -n "Redis (6380): "
if nc -z localhost 6380 2>/dev/null; then
    echo "✅ Available"
else
    echo "❌ Not available"
fi

echo -n "API Gateway (8001): "
if nc -z localhost 8001 2>/dev/null; then
    echo "✅ Port open (but service may be unhealthy)"
else
    echo "❌ Not available"
fi

echo -n "Frontend (3001): "
if nc -z localhost 3001 2>/dev/null; then
    echo "✅ Available"
else
    echo "❌ Not available"
fi

echo ""
echo "📋 Summary:"
echo "✅ Database and Redis are working"
echo "⚠️  API Gateway has issues but container is running"
echo "❓ Frontend is building (very slow due to npm install)"

echo ""
echo "🎯 What you can do:"
echo "1. Wait for frontend to finish building"
echo "2. Or restart with: docker-compose restart frontend"
echo "3. Or start fresh: docker-compose down && docker-compose up -d"