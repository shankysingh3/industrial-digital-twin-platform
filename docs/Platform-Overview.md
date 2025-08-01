# Digital Twin Platform - Complete System Overview

## 🏗️ Platform Architecture

The Digital Twin Platform is a comprehensive **microservices-based** system designed for industrial IoT applications, specifically optimized for **oil & gas operations** and **ESG monitoring**. The platform supports real-time data ingestion, analytics, and visualization for complex industrial assets.

### 🎯 Core Capabilities
- **Real-time Data Ingestion** via Apache NiFi and Kafka
- **Time-series Data Storage** with TimescaleDB optimization
- **Configurable Asset Hierarchy** (8-level hierarchical structure)
- **Advanced Analytics** with 3D facility visualization
- **Rule-based Alerting** with customizable thresholds
- **Multi-tenant Support** with industry-specific templates
- **User Management** with role-based access control

## 🏢 System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Gateway   │    │   Backend       │
│   React TS      │◄──►│   FastAPI       │◄──►│   Services      │
│   Port: 3001    │    │   Port: 8001    │    │   Various Ports │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   WebSocket     │    │   Load Balancer │    │   Data Layer    │
│   Real-time     │    │   Nginx         │    │   PostgreSQL    │
│   Port: 8015    │    │   Port: 80/443  │    │   TimescaleDB   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Data Pipeline │    │   Monitoring    │    │   Caching       │
│   NiFi + Kafka  │    │   Grafana       │    │   Redis         │
│   Ports: 9090   │    │   Port: 3002    │    │   Port: 6380    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Services Overview

### **Core Services**
| Service | Port | Technology | Purpose |
|---------|------|------------|---------|
| **API Gateway** | 8001 | FastAPI | Authentication, routing, WebSocket management |
| **Frontend** | 3001 | React TS | User interface, analytics, configuration |
| **Asset Service** | 8011 | FastAPI | Asset management, hierarchy operations |
| **Data Ingestion** | 8003 | FastAPI | NiFi integration, Kafka publishing |
| **Alert Service** | 8002 | FastAPI | Rule engine, threshold monitoring |
| **WebSocket Service** | 8015 | FastAPI | Real-time data streaming |
| **Config Service** | 8006 | FastAPI | Platform configuration, user management |

### **Infrastructure Services**
| Service | Port | Technology | Purpose |
|---------|------|------------|---------|
| **PostgreSQL** | 5433 | TimescaleDB | Time-series data storage |
| **Redis** | 6380 | Redis 7 | Caching, session management |
| **Apache Kafka** | 9092 | Confluent | Message streaming |
| **Apache NiFi** | 9090 | NiFi 1.23 | Data integration, ETL |
| **Nginx** | 80/443 | Nginx | Load balancing, reverse proxy |

### **Monitoring Services**
| Service | Port | Technology | Purpose |
|---------|------|------------|---------|
| **Grafana** | 3002 | Grafana | Metrics visualization |
| **Prometheus** | 9091 | Prometheus | Metrics collection |

## 🎛️ Control Panel - Service Status Check

### **1. Check All Services Status**
```bash
# Check Docker containers
docker-compose ps

# Check service health
curl http://localhost:8001/health    # API Gateway
curl http://localhost:8006/health    # Configuration Service
curl http://localhost:8015/health    # WebSocket Service
```

### **2. Access Web Interfaces**
- **Frontend Application**: http://localhost:3001
- **NiFi Data Flows**: http://localhost:9090/nifi
- **Grafana Monitoring**: http://localhost:3002 (admin/admin)
- **API Documentation**: http://localhost:8001/docs

### **3. Database Connection Test**
```bash
# Connect to PostgreSQL
docker exec -it dt_postgres psql -U dtuser -d digital_twin

# Check TimescaleDB
SELECT * FROM pg_extension WHERE extname = 'timescaledb';

# Check time-series data
SELECT COUNT(*) FROM time_series_data;
```

## 🔧 Common Troubleshooting

### **Service Won't Start**
```bash
# Check logs
docker-compose logs [service-name]

# Restart specific service
docker-compose restart [service-name]

# Rebuild if needed
docker-compose build [service-name]
```

### **Database Connection Issues**
```bash
# Check PostgreSQL status
docker exec dt_postgres pg_isready -U dtuser

# Reset database
docker-compose down -v
docker-compose up postgres -d
```

### **Frontend Build Errors**
```bash
# Clear node modules
cd services/frontend
rm -rf node_modules package-lock.json
npm install

# Check TypeScript errors
npm run lint
```

### **NiFi Flow Issues**
- **Login**: http://localhost:9090/nifi (admin/ctsBtRBKHRAx69EqUghvvgEvjnaLjFEB)
- **Import Templates**: Upload `.xml` flow templates
- **Check Connections**: Verify Kafka and database connections

## 📊 Data Flow Architecture

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   IoT       │    │   Apache    │    │   Apache    │    │   TimescaleDB│
│   Sensors   │───►│   NiFi      │───►│   Kafka     │───►│   Database   │
│             │    │   ETL       │    │   Streaming │    │   Storage    │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                            │                                      │
                            ▼                                      ▼
                   ┌─────────────┐                        ┌─────────────┐
                   │   WebSocket │                        │   Frontend  │
                   │   Real-time │◄──────────────────────►│   Analytics │
                   │   Updates   │                        │   Dashboard │
                   └─────────────┘                        └─────────────┘
```

## 🔐 Security Configuration

### **Authentication**
- **JWT Tokens** for API authentication
- **Role-based Access Control** (RBAC)
- **Password Policies** with account lockout
- **Session Management** via Redis

### **Network Security**
- **Internal Docker Network** (`dt_network`)
- **Nginx SSL Termination** (configured for HTTPS)
- **Service-to-service** communication via internal DNS

## 📈 Performance Optimization

### **Database Optimization**
- **TimescaleDB Hypertables** for time-series data
- **Automatic Partitioning** by time intervals
- **Compression** for historical data
- **Indexing Strategy** for query performance

### **Caching Strategy**
- **Redis Caching** for frequently accessed data
- **API Response Caching** with TTL
- **Session Storage** in Redis
- **Real-time Data Buffering**

## 🚨 Monitoring & Alerting

### **Health Checks**
- **Container Health Checks** for all services
- **Database Connection Monitoring**
- **API Endpoint Monitoring**
- **WebSocket Connection Status**

### **Metrics Collection**
- **Prometheus Metrics** for service monitoring
- **Grafana Dashboards** for visualization
- **Custom Business Metrics** in TimescaleDB
- **Real-time KPI Tracking**

## 🔄 Deployment & Scaling

### **Development Deployment**
```bash
# Start all services
docker-compose up -d

# Scale specific services
docker-compose up -d --scale websocket-service=3

# Update configuration
docker-compose restart configuration-service
```

### **Production Considerations**
- **Container Orchestration** (Kubernetes recommended)
- **Database Clustering** for high availability
- **Load Balancer Configuration** for multiple instances
- **Backup Strategy** for critical data

## 📚 Next Steps

1. **Review Individual Service Documentation** (see other .md files)
2. **Configure Industry Templates** via Platform Configuration
3. **Set Up Data Sources** via NiFi integration
4. **Create Custom Analytics** using the advanced charts
5. **Configure Alerting Rules** for monitoring

---

**Last Updated**: January 2025  
**Platform Version**: 1.0.0  
**Contact**: Digital Twin Platform Team