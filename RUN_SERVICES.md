# 🚀 How to Run Digital Twin Platform Services

## Method 1: One Command (Easiest)

```bash
# Make sure you're in the right directory
cd C:\Users\ReMarkt\Desktop\Projects\digital-twin-directory

# Start everything
docker-compose up -d
```

## Method 2: Step by Step

```bash
# 1. Start core infrastructure
docker-compose up -d postgres redis

# 2. Start messaging (optional for basic functionality)
docker-compose up -d zookeeper kafka

# 3. Start main application
docker-compose up -d api-gateway frontend

# 4. Start additional services (optional)
docker-compose up -d nifi grafana prometheus nginx
```

## Method 3: Using Scripts

```bash
# Setup (first time only)
./scripts/setup-dev.sh

# Start everything with health checks
./scripts/start-dev.sh

# View logs
./scripts/logs.sh

# Stop everything
./scripts/stop-dev.sh
```

## 🌐 Access URLs (Updated Ports)

| Service | URL | Credentials |
|---------|-----|-------------|
| **Main App** | http://localhost:3001 | admin/admin123 |
| **API Docs** | http://localhost:8001/docs | - |
| **NiFi** | http://localhost:9090 | admin/ctsBtRBKHRAx69EqUghvvgEvjnaLjFEB |
| **Grafana** | http://localhost:3001 | admin/admin |

## 🔍 Check Service Status

```bash
# See all running services
docker-compose ps

# Check specific service logs
docker-compose logs frontend
docker-compose logs api-gateway

# Check health
curl http://localhost:8001/health
curl http://localhost:3001
```

## 🐛 Troubleshooting

### If services won't start:
```bash
# Stop everything
docker-compose down

# Remove old containers
docker-compose down -v

# Start fresh
docker-compose up -d
```

### If ports are busy:
- The ports have been updated to avoid conflicts:
- Frontend: 3001 (instead of 3000)
- API: 8001 (instead of 8000)  
- PostgreSQL: 5433 (instead of 5432)
- Redis: 6380 (instead of 6379)

### TailwindCSS Error Fix:
**Make sure you're in the correct directory:**
```bash
# ✅ Correct path
cd C:\Users\ReMarkt\Desktop\Projects\digital-twin-directory

# ❌ Wrong path (causes TailwindCSS error)
# Don't be in: C:/Users/ReMarkt/Desktop/Projects/i.sustain/
```

## 🎯 Quick Test

Once services are running:

1. **Open browser:** http://localhost:3001
2. **Login with:** admin / admin123
3. **Check API:** http://localhost:8001/docs

That's it! 🎉