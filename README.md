# 🏭 Industrial Digital Twin Platform

[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-red.svg)](https://github.com/shankysingh3/industrial-digital-twin-platform/blob/main/LICENSE)
[![Docker](https://img.shields.io/badge/Docker-Enabled-blue.svg)](https://www.docker.com/)
[![Microservices](https://img.shields.io/badge/Architecture-Microservices-green.svg)](https://microservices.io/)
[![React](https://img.shields.io/badge/Frontend-React-blue.svg)](https://reactjs.org/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-blue.svg)](https://www.postgresql.org/)

A comprehensive **enterprise-grade** industrial IoT platform for real-time asset monitoring, predictive maintenance, and operational intelligence. Built with modern microservices architecture and designed for oil & gas, manufacturing, and industrial operations.

## ✨ Key Features

- 🏗️ **20 Microservices Architecture** - Scalable, maintainable, production-ready
- 📊 **Real-time Analytics Dashboard** - Advanced visualizations and KPIs
- 🚨 **Intelligent Alerting System** - ML-powered anomaly detection
- 🔄 **Data Pipeline Integration** - Apache NiFi + Kafka streaming
- 🗄️ **Time-Series Database** - PostgreSQL + TimescaleDB for IoT data
- 🔧 **Asset Management** - Complete hierarchy and maintenance tracking
- 📱 **Responsive Web Interface** - Modern React-based frontend
- 🔒 **Enterprise Security** - Authentication, authorization, and data encryption

## 🏗️ Architecture Overview

The platform uses a microservices architecture with Docker containers for all services:

- **Frontend**: React-based web application with real-time dashboards
- **API Gateway**: FastAPI-based central API gateway
- **Asset Service**: Asset hierarchy and management
- **Alert Service**: Real-time alerting and notification system
- **Data Ingestion**: Apache NiFi integration for historian databases
- **ML Service**: Predictive maintenance and analytics
- **Notification Service**: Multi-channel notification handling

## 🔧 Infrastructure Services

- **PostgreSQL + TimescaleDB**: Time-series database for sensor data
- **Redis**: Caching and session management
- **Apache Kafka**: Real-time data streaming
- **Apache NiFi**: Data integration and ETL
- **Nginx**: Load balancer and reverse proxy

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Git
- 8GB+ RAM recommended
- 20GB+ free disk space

### One-Command Setup

```bash
# Clone and setup the development environment
git clone https://github.com/shankysingh3/industrial-digital-twin-platform.git
cd industrial-digital-twin-platform
./scripts/setup-dev.sh
./scripts/start-dev.sh
```

### Manual Setup

1. **Clone the repository:**
```bash
git clone https://github.com/shankysingh3/industrial-digital-twin-platform.git
cd industrial-digital-twin-platform
```

2. **Setup environment:**
```bash
chmod +x scripts/*.sh
cp .env.example .env
# Edit .env file as needed
```

3. **Start all services:**
```bash
docker-compose up --build -d
```

4. **Access the application:**
- 🌐 **Frontend**: http://localhost:3000
- 🔌 **API Gateway**: http://localhost:8001
- 📚 **API Documentation**: http://localhost:8001/docs
- 🔄 **NiFi UI**: http://localhost:9090 (admin/ctsBtRBKHRAx69EqUghvvgEvjnaLjFEB)
- 📊 **Grafana**: http://localhost:3002 (admin/admin)
- 🗄️ **Database Admin (Adminer)**: http://localhost:8080
- 🗄️ **Database Admin (pgAdmin)**: http://localhost:5051 (admin@admin.com/admin)

## 👤 Demo Accounts

| Role | Username | Password | Permissions |
|------|----------|----------|-------------|
| System Admin | `admin` | `admin123` | Full system access |
| Plant Manager | `plant_manager` | `plant123` | Plant-level oversight |
| Operations | `operations` | `ops123` | Day-to-day monitoring |

## 🛠️ Development Scripts

| Script | Description |
|--------|-------------|
| `./scripts/setup-dev.sh` | One-time development environment setup |
| `./scripts/start-dev.sh` | Start all services with health checks |
| `./scripts/stop-dev.sh` | Stop all services (with optional data cleanup) |
| `./scripts/restart.sh [service]` | Restart specific service or all services |
| `./scripts/rebuild.sh [service]` | Rebuild and restart services |
| `./scripts/logs.sh [service]` | View logs for specific service or all |

### Examples:
```bash
# View logs for API gateway
./scripts/logs.sh api-gateway

# Restart just the frontend
./scripts/restart.sh frontend

# Rebuild all services
./scripts/rebuild.sh
```

## 📁 Project Structure

```
industrial-digital-twin-platform/
├── 📂 services/                    # Microservices
│   ├── 🌐 frontend/               # React web application
│   ├── 🚪 api-gateway/            # FastAPI gateway service
│   ├── 🏭 asset-service/          # Asset management service
│   ├── 🚨 alert-service/          # Alert processing service
│   ├── 📊 data-ingestion/         # Data ingestion service
│   ├── 🤖 ml-service/             # Machine learning service
│   ├── 📧 notification-service/   # Notification handling
│   ├── 🔌 websocket-service/      # Real-time communication
│   └── ⚙️ configuration-service/  # System configuration
├── 📂 infrastructure/             # Infrastructure as Code
│   ├── 🐘 postgres/              # Database setup & migrations
│   ├── 🔄 kafka/                 # Kafka configuration
│   ├── 🌊 nifi/                  # NiFi templates & configs
│   ├── 📊 grafana/               # Monitoring dashboards
│   └── 🗄️ pgadmin/               # Database admin interface
├── 📂 docs/                      # Documentation
├── 📂 scripts/                   # Automation scripts
├── 📂 tests/                     # Integration tests
├── 🐳 docker-compose.yml         # Multi-service orchestration
├── 📋 requirements.txt           # Python dependencies
└── 📖 README.md                  # This file
```

## 🏗️ Service Architecture

### Frontend Services
- **React Frontend** (`:3000`) - Main user interface
- **Nginx** (`:80`) - Load balancer and reverse proxy

### Backend Services
- **API Gateway** (`:8001`) - Central API endpoint with authentication
- **Asset Service** (`:8011`) - Asset hierarchy and management
- **Alert Service** (`:8002`) - Real-time alerting system
- **Data Ingestion** (`:8003`) - Data collection and processing
- **ML Service** (`:8004`) - Predictive analytics and ML models
- **Notification Service** (`:8005`) - Multi-channel notifications
- **Configuration Service** (`:8006`) - System configuration management
- **WebSocket Service** (`:8015`) - Real-time communication

### Infrastructure Services
- **PostgreSQL + TimescaleDB** (`:5433`) - Primary database
- **Redis** (`:6380`) - Caching and session storage
- **Apache Kafka** (`:9092`) - Message streaming
- **Apache NiFi** (`:9090`) - Data pipeline orchestration
- **Grafana** (`:3002`) - Monitoring and visualization
- **Prometheus** (`:9091`) - Metrics collection

### Administration Tools
- **Adminer** (`:8080`) - Lightweight database admin
- **pgAdmin** (`:5051`) - Advanced PostgreSQL management

## 🚀 Deployment Options

### Development (Docker Compose)
```bash
# Quick start
docker-compose up -d

# With build
docker-compose up --build -d

# Scale specific services
docker-compose up -d --scale asset-service=3
```

### Production (Kubernetes)
```bash
# Apply manifests
kubectl apply -f k8s/

# Check deployment
kubectl get pods -n digital-twin
```

### Cloud Deployment
- **AWS ECS**: Ready-to-use task definitions
- **Google Cloud Run**: Serverless container deployment
- **Azure Container Instances**: Simplified container hosting

## 🔧 Configuration

### Environment Variables
Create `.env` file from template:
```bash
cp .env.example .env
```

Key configuration options:
```bash
# Database
DATABASE_URL=postgresql://dtuser:dtpassword@postgres:5432/digital_twin

# Redis
REDIS_URL=redis://redis:6379

# Kafka
KAFKA_BOOTSTRAP_SERVERS=kafka:29092

# Security
JWT_SECRET_KEY=your-secret-key-here
ENCRYPTION_KEY=your-encryption-key

# External APIs
HISTORIAN_API_URL=https://your-historian-api.com
OPC_UA_ENDPOINT=opc.tcp://your-opcua-server:4840
```

## 📊 Monitoring & Observability

### Built-in Dashboards
- **System Health**: Overall platform status
- **Asset Performance**: Real-time asset metrics
- **Data Pipeline**: Ingestion and processing metrics
- **Alert Analytics**: Alert trends and patterns

### Metrics Collection
- **Application Metrics**: Custom business metrics
- **Infrastructure Metrics**: CPU, memory, disk usage  
- **Database Metrics**: Query performance and connections
- **API Metrics**: Response times and error rates

## 🧪 Testing

### Run All Tests
```bash
# Unit tests
python -m pytest tests/unit/

# Integration tests  
python -m pytest tests/integration/

# End-to-end tests
python -m pytest tests/e2e/

# Load testing
locust -f tests/load/locustfile.py
```

### Test Coverage
```bash
# Generate coverage report
pytest --cov=services --cov-report=html
open htmlcov/index.html
```

## 🤝 Contributing

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

### Development Guidelines
- Follow [PEP 8](https://pep8.org/) for Python code
- Use [ESLint](https://eslint.org/) for JavaScript/TypeScript
- Write tests for new features
- Update documentation
- Follow conventional commit messages

## 🐛 Troubleshooting

### Common Issues

**Port conflicts:**
```bash
# Check port usage
netstat -tulpn | grep :3000

# Stop conflicting services
docker-compose down
```

**Database connection issues:**
```bash
# Check database health
docker-compose exec postgres pg_isready -U dtuser

# Reset database
docker-compose down -v
docker-compose up postgres -d
```

**Memory issues:**
```bash
# Increase Docker memory limit to 8GB+
# Clean up unused containers
docker system prune -a
```

### Getting Help
- 📖 [Documentation](./docs/)
- 🐛 [Issue Tracker](https://github.com/shankysingh3/industrial-digital-twin-platform/issues)
- 💬 [Discussions](https://github.com/shankysingh3/industrial-digital-twin-platform/discussions)

## 📄 License

This project is licensed under a Proprietary License - see the [LICENSE](LICENSE) file for details. Commercial use requires a separate license.

## 🙏 Acknowledgments

- **TimescaleDB** for time-series database capabilities
- **Apache NiFi** for data integration pipeline
- **Apache Kafka** for real-time data streaming
- **React** ecosystem for modern frontend development
- **FastAPI** for high-performance Python APIs

## 🏢 Enterprise Support

For enterprise deployments, custom integrations, or commercial support:
- 📧 Email: enterprise@digitaltwin.com
- 🌐 Website: https://digitaltwin.com
- 📞 Phone: +1-555-DIGITAL

---

*Built with ❤️ for industrial operations worldwide*
│   ├── 🌐 frontend/                # React frontend application
│   ├── 🔌 api-gateway/             # FastAPI main API gateway
│   ├── 🏭 asset-service/           # Asset management microservice
│   ├── ⚠️ alert-service/            # Alert processing service
│   ├── 📥 data-ingestion/          # NiFi integration service
│   ├── 🤖 ml-service/              # Machine learning service
│   └── 📧 notification-service/    # Notification handling
├── 🏗️ infrastructure/              # Infrastructure configuration
│   ├── 🐘 postgres/                # Database configuration & schema
│   ├── 🔴 redis/                   # Redis configuration
│   ├── 📊 kafka/                   # Kafka setup
│   ├── 🔄 nifi/                    # NiFi configuration
│   └── 🌐 nginx/                   # Load balancer config
├── ☸️ k8s/                         # Kubernetes manifests
├── 📜 scripts/                     # Development scripts
└── 📋 docs/                        # Additional documentation
```

## ✨ Features

### 🏭 Core Capabilities
- ✅ **Real-time Asset Monitoring**: Live sensor data streaming
- ✅ **9-Level Asset Hierarchy**: Complete industrial asset organization
- ✅ **Smart Alerting**: Configurable rules with ML-based thresholds
- ✅ **Predictive Maintenance**: AI-driven maintenance optimization
- ✅ **Multi-Tenant Architecture**: Enterprise-ready isolation
- ✅ **Role-Based Access Control**: Granular permission system

### 📊 Data Integration
- ✅ **Apache NiFi Integration**: Visual data flow management
- ✅ **Historian Support**: PI System, Wonderware, OPC-UA
- ✅ **Real-Time Streaming**: Apache Kafka data pipelines
- ✅ **Data Quality**: Automated validation and transformation
- ✅ **Protocol Support**: Modbus, MQTT, OPC-UA, REST APIs

### 🎨 User Interface
- ✅ **Drag & Drop**: Intuitive asset hierarchy builder
- ✅ **Connection Wizard**: Business-user friendly data source setup
- ✅ **Alert Builder**: Visual alert rule configuration
- ✅ **Real-Time Dashboards**: WebSocket-powered live updates
- ✅ **Maintenance Calendar**: Comprehensive work order management
- ✅ **Graph Wizard**: Custom KPI visualization builder

### 🔍 Analytics & Intelligence  
- ✅ **Performance Metrics**: OEE, efficiency, quality tracking
- ✅ **Trend Analysis**: Historical data visualization
- ✅ **What-If Scenarios**: Simulation and optimization
- ✅ **Compliance Monitoring**: Regulatory tracking and reporting

## 🔧 Configuration

### Environment Variables
Key configuration options in `.env`:

```bash
# Database
DATABASE_URL=postgresql+asyncpg://dtuser:dtpassword@postgres:5432/digital_twin

# Security
SECRET_KEY=your-secret-key-change-in-production
ACCESS_TOKEN_EXPIRE_MINUTES=30

# External Services
NIFI_API_URL=http://nifi:8080/nifi-api
KAFKA_BOOTSTRAP_SERVERS=kafka:29092

# Features
ENABLE_PREDICTIVE_MAINTENANCE=true
ENABLE_MULTI_TENANCY=true
```

### Database Schema
The platform includes 24 comprehensive tables covering:
- Asset hierarchy and relationships
- Time-series sensor data
- Alert management and escalation
- Maintenance planning and execution
- User management and audit trails
- Data quality and lineage tracking

## 🐛 Troubleshooting

### Common Issues

1. **Services not starting:**
```bash
# Check Docker is running
docker info

# Check logs
./scripts/logs.sh

# Rebuild services
./scripts/rebuild.sh
```

2. **Database connection issues:**
```bash
# Reset database
docker-compose down -v
./scripts/start-dev.sh
```

3. **Port conflicts:**
```bash
# Check what's using ports
netstat -tulpn | grep :3000
netstat -tulpn | grep :8000
```

### Health Checks
- API Health: http://localhost:8000/health
- Database: Check logs with `./scripts/logs.sh postgres`
- Redis: Check with `./scripts/logs.sh redis`

## 🚢 Production Deployment

For production deployment:

1. **Environment Setup:**
```bash
cp .env.example .env.production
# Configure production values
```

2. **Security:**
- Change all default passwords
- Use proper SSL certificates
- Configure firewall rules
- Enable authentication

3. **Monitoring:**
- Prometheus metrics: http://localhost:9091
- Grafana dashboards: http://localhost:3001
- Application logs: Centralized logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🎯 Roadmap

### Phase 1 (Current)
- [x] Core infrastructure setup
- [x] Basic asset management
- [x] Real-time data ingestion
- [x] Alert system foundation

### Phase 2 (Next)
- [ ] Advanced ML models
- [ ] Mobile application
- [ ] Enhanced visualizations
- [ ] Edge computing support

### Phase 3 (Future)
- [ ] AI-powered insights
- [ ] Advanced simulation
- [ ] Cloud deployment
- [ ] Enterprise integrations

---

**💡 Need Help?**
- 📖 Check the documentation in `/docs`
- 🐛 Report issues on GitHub
- 💬 Join our community discussions
- 📧 Contact the development team