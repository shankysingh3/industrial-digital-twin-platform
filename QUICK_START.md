# 🚀 Digital Twin Platform - Quick Start Guide

## Prerequisites Check
- ✅ Docker Desktop installed and running
- ✅ Git installed
- ✅ 8GB+ RAM available
- ✅ 20GB+ disk space

## Step 1: Setup (First Time Only)
```bash
# Navigate to project
cd C:\Users\ReMarkt\Desktop\Projects\digital-twin-directory

# Make scripts executable (if not already)
chmod +x scripts/*.sh

# Run setup script
./scripts/setup-dev.sh
```

## Step 2: Start Services
```bash
# Start all services
./scripts/start-dev.sh

# OR manually with docker-compose
docker-compose up -d
```

## Step 3: Verify Services
Check that services are running:
```bash
docker-compose ps
```

## Step 4: Access Applications

### 🌐 Web Interfaces
- **Frontend Application**: http://localhost:3001
- **API Documentation**: http://localhost:8001/docs
- **NiFi Data Integration**: http://localhost:9090
- **Grafana Monitoring**: http://localhost:3001 (Grafana)

### 👤 Demo Login Credentials
| Role | Username | Password |
|------|----------|----------|
| System Admin | `admin` | `admin123` |
| Plant Manager | `plant_manager` | `plant123` |
| Operations | `operations` | `ops123` |

### 🔌 Service Ports
| Service | External Port | Internal Port |
|---------|---------------|---------------|
| Frontend | 3001 | 3000 |
| API Gateway | 8001 | 8000 |
| PostgreSQL | 5433 | 5432 |
| Redis | 6380 | 6379 |
| Kafka | 9092 | 9092 |
| NiFi | 9090 | 8080 |
| Grafana | 3001 | 3000 |

## Common Commands

### 📋 Useful Scripts
```bash
# View logs for all services
./scripts/logs.sh

# View logs for specific service
./scripts/logs.sh frontend
./scripts/logs.sh api-gateway

# Restart all services
./scripts/restart.sh

# Restart specific service
./scripts/restart.sh frontend

# Stop all services
./scripts/stop-dev.sh

# Rebuild services (after code changes)
./scripts/rebuild.sh
```

### 🐳 Direct Docker Commands
```bash
# Check service status
docker-compose ps

# View logs
docker-compose logs -f [service-name]

# Stop services
docker-compose down

# Stop and remove volumes (clean slate)
docker-compose down -v

# Start specific services
docker-compose up -d postgres redis api-gateway frontend
```

## Troubleshooting

### 🔧 Port Conflicts
If you get "port already allocated" errors:
1. Check what's using the ports: `netstat -tulpn | grep :3001`
2. Stop conflicting services
3. Or modify ports in `docker-compose.yml`

### 🗄️ Database Issues
```bash
# Reset database completely
docker-compose down -v
docker-compose up -d postgres
# Wait 30 seconds for DB to initialize
docker-compose up -d api-gateway
```

### 🔄 Service Not Starting
```bash
# Check logs
./scripts/logs.sh [service-name]

# Rebuild service
./scripts/rebuild.sh [service-name]

# Check Docker is running
docker info
```

### 🌐 Frontend TailwindCSS Error
- Make sure you're in the correct project directory
- Don't run `npm start` directly - use Docker
- Path should be: `digital-twin-directory` NOT `i.sustain`

## Health Checks

### ✅ Verify Everything is Working
```bash
# API Health
curl http://localhost:8001/health

# Frontend (should return HTML)
curl http://localhost:3001

# Database connection
docker-compose exec postgres pg_isready -U dtuser

# Redis
docker-compose exec redis redis-cli ping
```

## Next Steps

1. **Login** to the frontend: http://localhost:3001
2. **Explore** the dashboard and asset management
3. **Check API docs**: http://localhost:8001/docs
4. **Configure data sources** in NiFi: http://localhost:9090
5. **View monitoring** in Grafana: http://localhost:3001

## Development Workflow

### 🔄 Making Changes
1. Edit code in your IDE
2. For backend changes: `./scripts/restart.sh api-gateway`
3. For frontend changes: `./scripts/restart.sh frontend`
4. For major changes: `./scripts/rebuild.sh`

### 📊 Monitoring
- Check service status: `docker-compose ps`
- View real-time logs: `./scripts/logs.sh`
- Monitor resources: Docker Desktop dashboard

---

**🎉 You're all set!** The Digital Twin Platform should now be running and accessible.