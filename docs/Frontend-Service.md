# Frontend Service Documentation

## 🖥️ Service Overview

The **Frontend Service** is a modern React TypeScript application that provides the user interface for the Digital Twin Platform. Built with **Material-UI** (MUI), it offers real-time analytics, 3D facility visualization, and comprehensive platform configuration capabilities.

**Port**: 3001  
**Technology**: React 18 + TypeScript + Material-UI  
**Container**: `dt_frontend`

## 🏗️ Architecture & Features

### **Core Capabilities**
1. **Real-time Analytics Dashboard** - Live data visualization with WebSocket integration
2. **3D Facility Visualization** - Interactive plant schematics with data overlays
3. **Asset Management** - Hierarchical asset tree with import/export
4. **Platform Configuration** - Industry templates, user management, system settings
5. **Alert Management** - Rule configuration and threshold monitoring
6. **Data Source Management** - NiFi integration with visual flow editor

### **Application Structure**
```
src/
├── components/           # Reusable UI components
├── pages/               # Route-based page components
├── hooks/               # Custom React hooks
├── store/               # State management (Zustand)
├── utils/               # API clients and utilities
├── types/               # TypeScript type definitions
└── App.tsx              # Main application component
```

## 📚 Tech Stack & Libraries

### **Core Framework**
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0", 
  "typescript": "^4.9.5",
  "react-scripts": "5.0.1"
}
```

### **UI Framework & Styling**
```json
{
  "@mui/material": "^5.15.0",           // Material-UI components
  "@mui/icons-material": "^5.15.0",     // Material-UI icons
  "@emotion/react": "^11.11.1",         // CSS-in-JS styling
  "@emotion/styled": "^11.11.0",        // Styled components
  "@mui/x-data-grid": "^6.18.2",        // Advanced data grids
  "@mui/x-charts": "^6.18.3",           // Chart components
  "@mui/x-date-pickers": "^6.18.2"      // Date/time pickers
}
```

### **Data Visualization**
```json
{
  "recharts": "^2.8.0",                 // Chart library for analytics
  "react-beautiful-dnd": "^13.1.1",     // Drag-and-drop interface
  "react-dnd": "^16.0.1",               // Advanced drag-and-drop
  "react-dnd-html5-backend": "^16.0.1"  // HTML5 backend for DnD
}
```

### **State Management & API**
```json
{
  "zustand": "^4.4.7",                  // Lightweight state management
  "react-query": "^3.39.3",             // Server state management
  "axios": "^1.6.2",                    // HTTP client
  "socket.io-client": "^4.7.4"          // WebSocket client
}
```

### **Form Handling & Utilities**
```json
{
  "react-hook-form": "^7.48.2",         // Form management
  "yup": "^1.4.0",                      // Schema validation
  "@hookform/resolvers": "^3.3.2",      // Form resolvers
  "date-fns": "^2.30.0",                // Date utilities
  "lodash": "^4.17.21",                 // Utility functions
  "react-hot-toast": "^2.4.1"           // Toast notifications
}
```

## 🎨 Component Architecture

### **Page Components**

#### **1. Analytics Page** (`pages/Analytics.tsx`)
```tsx
const Analytics: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [selectedMetric, setSelectedMetric] = useState('emissions');
  const [timeRange, setTimeRange] = useState('24h');
  
  // WebSocket integration for real-time data
  const { isConnected, subscribe, lastMessage } = useWebSocket({
    url: process.env.REACT_APP_WS_URL || 'ws://localhost:8015',
    userId: user?.username || 'anonymous'
  });

  return (
    <Box sx={{ p: 3 }}>
      <Tabs value={tabValue} onChange={handleTabChange}>
        <Tab label="Real-time Monitoring" icon={<TimelineIcon />} />
        <Tab label="3D Facility View" icon={<ViewArIcon />} />
        <Tab label="Advanced Analytics" icon={<AnalyticsIcon />} />
        <Tab label="KPI Dashboard" icon={<AssessmentIcon />} />
        <Tab label="Predictive Analytics" icon={<TrendingUpIcon />} />
      </Tabs>
      
      <TabPanel value={tabValue} index={0}>
        {/* Real-time monitoring charts */}
      </TabPanel>
      
      <TabPanel value={tabValue} index={1}>
        <Advanced3DVisualization />
      </TabPanel>
      
      <TabPanel value={tabValue} index={2}>
        <AdvancedAnalyticsCharts 
          selectedMetric={selectedMetric} 
          timeRange={timeRange} 
        />
      </TabPanel>
    </Box>
  );
};
```

#### **2. Platform Configuration** (`pages/PlatformConfiguration.tsx`)
```tsx
const PlatformConfiguration: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [hierarchyLevels, setHierarchyLevels] = useState<HierarchyDefinition[]>([]);
  const [metricDefinitions, setMetricDefinitions] = useState<MetricDefinition[]>([]);

  // Load configuration data
  useEffect(() => {
    loadConfigurationData();
  }, []);

  const loadConfigurationData = async () => {
    const [hierarchyData, metricsData, rulesData, userData] = await Promise.all([
      hierarchyApi.getHierarchyDefinitions(),
      metricsApi.getMetricDefinitions({ active_only: true }),
      rulesApi.getRuleTemplates({ active_only: true }),
      usersApi.getUserStats()
    ]);
    
    setHierarchyLevels(hierarchyData.items || []);
    setMetricDefinitions(metricsData.items || []);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Tabs value={tabValue} onChange={handleTabChange}>
        <Tab label="Industry Templates" icon={<IndustryIcon />} />
        <Tab label="Hierarchy Configuration" icon={<HierarchyIcon />} />
        <Tab label="Metrics Configuration" icon={<MetricsIcon />} />
        <Tab label="Rule Templates" icon={<RulesIcon />} />
        <Tab label="User Management" icon={<UsersIcon />} />
      </Tabs>
    </Box>
  );
};
```

### **Advanced Components**

#### **3D Visualization Component** (`components/Advanced3DVisualization.tsx`)
```tsx
const Advanced3DVisualization: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [config, setConfig] = useState<Mock3DVisualization>({
    facilityModel: 'refinery_main',
    viewMode: '3d',
    dataOverlay: 'temperature',
    timeRange: '1h',
    alertsVisible: true,
    equipmentLabels: true
  });

  // Real-time data simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setEquipmentData(prevData => 
        prevData.map(equipment => ({
          ...equipment,
          temperature: equipment.temperature + (Math.random() - 0.5) * 10,
          pressure: Math.max(0, equipment.pressure + (Math.random() - 0.5) * 2),
          emissions: Math.max(0, equipment.emissions + (Math.random() - 0.5) * 1)
        }))
      );
      initializeVisualization();
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const drawEquipmentWithOverlay = (ctx: CanvasRenderingContext2D) => {
    equipmentData.forEach((equipment, index) => {
      const x = 150 + index * 200;
      const y = 300;
      
      // Equipment representation with status colors
      ctx.fillStyle = getStatusColor(equipment.status);
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, 2 * Math.PI);
      ctx.fill();
      
      // Data overlay heat map
      if (config.dataOverlay !== 'none') {
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, 50);
        // Color coding based on data overlay type
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, 50, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
  };

  return (
    <Box>
      <Paper sx={{ p: 2, mb: 2 }}>
        {/* Configuration controls */}
      </Paper>
      
      <Grid container spacing={2}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ position: 'relative', height: 600 }}>
            <canvas
              ref={canvasRef}
              width={800}
              height={600}
              onClick={handleEquipmentSelection}
              onMouseMove={handleMouseMove}
            />
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={4}>
          {/* Equipment details panel */}
        </Grid>
      </Grid>
    </Box>
  );
};
```

#### **Advanced Analytics Charts** (`components/AdvancedAnalyticsCharts.tsx`)
```tsx
const AdvancedAnalyticsCharts: React.FC<AdvancedAnalyticsChartsProps> = ({
  selectedMetric = 'emissions',
  timeRange = '24h'
}) => {
  const [chartType, setChartType] = useState('multi_line');
  const [showThresholds, setShowThresholds] = useState(true);

  const renderEmissionsChart = () => {
    switch (chartType) {
      case 'multi_line':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={emissionsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="CO2" stroke="#8884d8" strokeWidth={2} name="CO2 (kg/h)" />
              <Line type="monotone" dataKey="CH4" stroke="#82ca9d" strokeWidth={2} name="CH4 (kg/h)" />
              <Line type="monotone" dataKey="NOx" stroke="#ffc658" strokeWidth={2} name="NOx (kg/h)" />
              {showThresholds && (
                <ReferenceLine y={140} stroke="#f44336" strokeDasharray="5 5" label="CO2 Limit" />
              )}
            </LineChart>
          </ResponsiveContainer>
        );
        
      case 'stacked_area':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={emissionsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="CO2" stackId="1" stroke="#8884d8" fill="#8884d8" />
              <Area type="monotone" dataKey="CH4" stackId="1" stroke="#82ca9d" fill="#82ca9d" />
            </AreaChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <Box>
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Chart Type</InputLabel>
              <Select value={chartType} onChange={(e) => setChartType(e.target.value)}>
                <MenuItem value="multi_line">Multi-Line Trend</MenuItem>
                <MenuItem value="stacked_area">Stacked Area</MenuItem>
                <MenuItem value="correlation">Correlation Plot</MenuItem>
                <MenuItem value="heat_map">Heat Map</MenuItem>
                <MenuItem value="box_plot">Box Plot</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            {getChartTitle()}
          </Typography>
          {getChartByMetric()}
        </CardContent>
      </Card>
    </Box>
  );
};
```

## 🔌 API Integration

### **Configuration API Client** (`utils/configurationApi.ts`)
```typescript
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8001';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for authentication
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const hierarchyApi = {
  getHierarchyDefinitions: async (): Promise<HierarchyDefinitionList> => {
    const response = await api.get('/api/v1/hierarchy/definitions');
    return response.data;
  },

  createHierarchyDefinition: async (definition: HierarchyDefinitionCreate): Promise<HierarchyDefinition> => {
    const response = await api.post('/api/v1/hierarchy/definitions', definition);
    return response.data;
  },

  getHierarchyTemplate: async (templateName: string): Promise<HierarchyDefinition[]> => {
    const response = await api.get(`/api/v1/hierarchy/templates/${templateName}`);
    return response.data;
  }
};

export const usersApi = {
  getUsers: async (params: GetUsersParams = {}): Promise<UserList> => {
    const response = await api.get('/api/v1/users', { params });
    return response.data;
  },

  createUser: async (userData: UserCreate): Promise<UserSummary> => {
    const response = await api.post('/api/v1/users', userData);
    return response.data;
  }
};
```

### **WebSocket Hook** (`hooks/useWebSocket.ts`)
```typescript
import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseWebSocketOptions {
  url: string;
  userId: string;
  onMessage?: (message: any) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export const useWebSocket = (options: UseWebSocketOptions) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);

  useEffect(() => {
    const newSocket = io(options.url, {
      query: { userId: options.userId }
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      options.onConnect?.();
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      options.onDisconnect?.();
    });

    newSocket.on('message', (message: any) => {
      setLastMessage(message);
      options.onMessage?.(message);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [options.url, options.userId]);

  const subscribe = useCallback((channel: string) => {
    socket?.emit('subscribe', channel);
  }, [socket]);

  const unsubscribe = useCallback((channel: string) => {
    socket?.emit('unsubscribe', channel);
  }, [socket]);

  const sendMessage = useCallback((message: any) => {
    socket?.emit('message', message);
  }, [socket]);

  return {
    socket,
    isConnected,
    lastMessage,
    subscribe,
    unsubscribe,
    sendMessage
  };
};
```

## 🏪 State Management

### **Authentication Store** (`store/authStore.ts`)
```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  full_name: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: (token: string, user: User) => {
        localStorage.setItem('access_token', token);
        set({ token, user, isAuthenticated: true });
      },

      logout: () => {
        localStorage.removeItem('access_token');
        set({ token: null, user: null, isAuthenticated: false });
      },

      updateUser: (userData: Partial<User>) => {
        const currentUser = get().user;
        if (currentUser) {
          set({ user: { ...currentUser, ...userData } });
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token, 
        isAuthenticated: state.isAuthenticated 
      }),
    }
  )
);
```

## 🎨 Theming & Styling

### **Material-UI Theme Configuration**
```typescript
// theme.ts
import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 500,
    },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    },
  },
});
```

### **Custom Styled Components**
```typescript
// Styled components for specific use cases
import { styled } from '@mui/material/styles';
import { Paper, Box } from '@mui/material';

export const StyledDashboardCard = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: theme.shadows[8],
  },
}));

export const StyledMetricBox = styled(Box)(({ theme, status }: { theme: any; status: string }) => ({
  padding: theme.spacing(1),
  borderRadius: theme.shape.borderRadius,
  backgroundColor: 
    status === 'critical' ? theme.palette.error.light :
    status === 'warning' ? theme.palette.warning.light :
    theme.palette.success.light,
  color: theme.palette.getContrastText(
    status === 'critical' ? theme.palette.error.light :
    status === 'warning' ? theme.palette.warning.light :
    theme.palette.success.light
  ),
}));
```

## 🚨 Troubleshooting Guide

### **1. Build/Start Issues**

**Symptoms:**
- `npm start` fails
- TypeScript compilation errors
- Module not found errors

**Solutions:**
```bash
# Clear node modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Check TypeScript configuration
npx tsc --noEmit

# Clear React Scripts cache
rm -rf node_modules/.cache
npm start
```

**Common TypeScript Errors:**
```typescript
// Missing type definitions
npm install @types/lodash @types/react-beautiful-dnd

// Module resolution issues
// Add to tsconfig.json:
{
  "compilerOptions": {
    "moduleResolution": "node",
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true
  }
}
```

### **2. API Connection Issues**

**Symptoms:**
- API calls returning 404/500 errors
- CORS errors in browser console
- Authentication failures

**Debug Steps:**
```typescript
// Check API base URL
console.log('API URL:', process.env.REACT_APP_API_URL);

// Test API connectivity
const testApiConnection = async () => {
  try {
    const response = await fetch('http://localhost:8001/health');
    const data = await response.json();
    console.log('API Health:', data);
  } catch (error) {
    console.error('API Connection Error:', error);
  }
};

// Check authentication token
const token = localStorage.getItem('access_token');
console.log('Auth Token:', token ? 'Present' : 'Missing');
```

### **3. WebSocket Connection Issues**

**Symptoms:**
- Real-time updates not working
- WebSocket connection errors
- Data not updating in dashboard

**Debug Steps:**
```typescript
// Test WebSocket connection
const testWebSocket = () => {
  const socket = io('ws://localhost:8015');
  
  socket.on('connect', () => {
    console.log('WebSocket connected:', socket.id);
  });
  
  socket.on('disconnect', () => {
    console.log('WebSocket disconnected');
  });
  
  socket.on('connect_error', (error) => {
    console.error('WebSocket connection error:', error);
  });
};

// Check browser network tab for WebSocket connection status
// Verify WebSocket service is running on port 8015
```

### **4. Chart Rendering Issues**

**Symptoms:**
- Charts not displaying
- Data visualization errors
- Canvas rendering problems

**Solutions:**
```typescript
// Check data format for charts
console.log('Chart Data:', chartData);

// Verify data structure matches chart requirements
const validateChartData = (data: any[]) => {
  return data.every(item => 
    item.hasOwnProperty('timestamp') && 
    item.hasOwnProperty('value')
  );
};

// Canvas context issues
const canvas = canvasRef.current;
if (canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    console.error('Cannot get 2D context');
  }
}
```

### **5. Performance Issues**

**Symptoms:**
- Slow page loading
- Laggy interactions
- High memory usage

**Optimization Steps:**
```typescript
// Implement React.memo for expensive components
const OptimizedChart = React.memo(({ data }) => {
  return <LineChart data={data} />;
});

// Use useMemo for expensive calculations
const processedData = useMemo(() => {
  return rawData.map(item => ({
    ...item,
    calculatedValue: expensiveCalculation(item)
  }));
}, [rawData]);

// Implement virtualization for large lists
import { FixedSizeList as List } from 'react-window';

const VirtualizedList = ({ items }) => (
  <List
    height={600}
    itemCount={items.length}
    itemSize={50}
    itemData={items}
  >
    {({ index, style, data }) => (
      <div style={style}>
        {data[index].name}
      </div>
    )}
  </List>
);
```

## 📱 Responsive Design

### **Breakpoint Configuration**
```typescript
// Material-UI breakpoints
const theme = createTheme({
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 900,
      lg: 1200,
      xl: 1536,
    },
  },
});

// Responsive Grid Layout
<Grid container spacing={3}>
  <Grid item xs={12} sm={6} md={4} lg={3}>
    <DashboardCard />
  </Grid>
</Grid>

// Responsive Typography
<Typography 
  variant="h4" 
  sx={{
    fontSize: {
      xs: '1.5rem',
      sm: '2rem',
      md: '2.5rem'
    }
  }}
>
  Responsive Title
</Typography>
```

## 🔧 Environment Configuration

### **Environment Variables** (`.env`)
```bash
# API Configuration
REACT_APP_API_URL=http://localhost:8001
REACT_APP_WS_URL=ws://localhost:8015

# Feature Flags
REACT_APP_ENABLE_3D_VISUALIZATION=true
REACT_APP_ENABLE_ADVANCED_ANALYTICS=true
REACT_APP_DEBUG_MODE=false

# Build Configuration
GENERATE_SOURCEMAP=true
TSC_COMPILE_ON_ERROR=true
```

### **Build Configuration** (`package.json`)
```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject",
    "lint": "eslint src --ext .ts,.tsx",
    "lint:fix": "eslint src --ext .ts,.tsx --fix",
    "format": "prettier --write src/**/*.{ts,tsx,json,css,md}"
  },
  "proxy": "http://api-gateway:8000"
}
```

---

**Framework Version**: React 18.2.0  
**TypeScript Version**: 4.9.5  
**Material-UI Version**: 5.15.0  
**Last Updated**: January 2025