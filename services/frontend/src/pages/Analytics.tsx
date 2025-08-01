import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Alert,
  LinearProgress
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Analytics as AnalyticsIcon,
  Timeline as TimelineIcon,
  Assessment as AssessmentIcon,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  ShowChart as ShowChartIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Settings as SettingsIcon,
  ExpandMore as ExpandMoreIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  FilterList as FilterIcon,
  DateRange as DateRangeIcon,
  ViewInAr as ViewArIcon,
  LocalGasStation as EmissionsIcon,
  Speed as EfficiencyIcon,
  Water as WaterIcon,
  Engineering as ProductionIcon
} from '@mui/icons-material';
import AdvancedAnalyticsCharts from '../components/AdvancedAnalyticsCharts';
import RealTimeDataMonitor from '../components/RealTimeDataMonitor';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter
} from 'recharts';
import { useQuery } from 'react-query';
import { formatDistanceToNow } from 'date-fns';
import { useWebSocket } from '../hooks/useWebSocket';
import { useAuthStore } from '../store/authStore';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`analytics-tabpanel-${index}`}
      aria-labelledby={`analytics-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const Analytics: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState('all');
  const [timeRange, setTimeRange] = useState('24h');
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);
  const [chartType, setChartType] = useState('line');
  const [selectedMetric, setSelectedMetric] = useState('emissions');
  const [realtimeData, setRealtimeData] = useState<any[]>([]);
  const [lastUpdateTime, setLastUpdateTime] = useState<Date>(new Date());
  const [advancedFeaturesOpen, setAdvancedFeaturesOpen] = useState(false);
  const [fullScreenMode, setFullScreenMode] = useState(false);
  const [chartSettingsOpen, setChartSettingsOpen] = useState(false);
  const [investigateDialogOpen, setInvestigateDialogOpen] = useState(false);
  const [selectedAnomaly, setSelectedAnomaly] = useState<any>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'info' });
  
  const { user } = useAuthStore();

  // WebSocket connection for real-time data
  const {
    isConnected: wsConnected,
    subscribe,
    unsubscribe,
    lastMessage
  } = useWebSocket({
    url: process.env.REACT_APP_WS_URL || 'ws://localhost:8015',
    userId: user?.username || 'demo_user',
    reconnectInterval: 5000, // 5 seconds initial delay
    maxReconnectAttempts: 3, // Limit reconnection attempts
    onMessage: (message) => {
      if (message.type === 'sensor_data' && realTimeEnabled) {
        const sensorData = message.data;
        setRealtimeData(prev => {
          const newData = [...prev];
          
          // Find existing entry or create new one
          let dataPoint = newData.find(d => d.timestamp === sensorData.timestamp.split('T')[1].split('.')[0]);
          if (!dataPoint) {
            dataPoint = {
              timestamp: sensorData.timestamp,
              time: new Date(sensorData.timestamp).toLocaleTimeString([], { 
                hour: '2-digit', 
                minute: '2-digit' 
              })
            };
            newData.push(dataPoint);
          }
          
          // Update sensor value
          dataPoint[sensorData.sensor_type] = sensorData.value;
          
          // Keep only last 50 data points for performance
          if (newData.length > 50) {
            newData.shift();
          }
          
          return newData.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        });
        
        setLastUpdateTime(new Date());
      }
    },
    onConnect: () => {
      console.log('Connected to WebSocket');
      // Subscribe to sensor data channels
      if (selectedAsset === 'all') {
        ['UNIT_001', 'UNIT_002', 'UNIT_003', 'UNIT_004'].forEach(assetId => {
          subscribe(`asset:${assetId}`);
        });
      } else {
        subscribe(`asset:${selectedAsset}`);
      }
    }
  });

  // Handle asset selection changes for WebSocket subscriptions
  useEffect(() => {
    if (!wsConnected) return;
    
    // Unsubscribe from all previous subscriptions
    ['UNIT_001', 'UNIT_002', 'UNIT_003', 'UNIT_004'].forEach(assetId => {
      unsubscribe(`asset:${assetId}`);
    });
    
    // Subscribe to new selection
    if (selectedAsset === 'all') {
      ['UNIT_001', 'UNIT_002', 'UNIT_003', 'UNIT_004'].forEach(assetId => {
        subscribe(`asset:${assetId}`);
      });
    } else {
      subscribe(`asset:${selectedAsset}`);
    }
  }, [selectedAsset, wsConnected, subscribe, unsubscribe]);

  // Mock real-time data with auto-refresh (fallback when WebSocket is not connected)
  const { data: timeSeriesData, isLoading: timeSeriesLoading } = useQuery(
    ['timeSeries', selectedAsset, timeRange],
    async () => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Generate mock time-series data
      const now = new Date();
      const hours = timeRange === '24h' ? 24 : timeRange === '7d' ? 168 : 720;
      const interval = timeRange === '24h' ? 60 : timeRange === '7d' ? 60 * 6 : 60 * 24;
      
      const data = [];
      for (let i = hours; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - i * interval * 60000);
        data.push({
          timestamp: timestamp.toISOString(),
          temperature: 85 + Math.sin(i * 0.1) * 10 + Math.random() * 5,
          pressure: 45 + Math.cos(i * 0.08) * 8 + Math.random() * 3,
          flow_rate: 120 + Math.sin(i * 0.12) * 20 + Math.random() * 8,
          efficiency: 88 + Math.sin(i * 0.05) * 5 + Math.random() * 3,
          power_consumption: 250 + Math.cos(i * 0.07) * 30 + Math.random() * 10
        });
      }
      return data;
    },
    { 
      refetchInterval: realTimeEnabled ? 5000 : false // Refresh every 5 seconds if real-time enabled
    }
  );

  const { data: analyticsMetrics, isLoading: metricsLoading } = useQuery(
    'analyticsMetrics',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 800));
      return {
        kpis: [
          {
            name: 'Overall Equipment Effectiveness',
            current: 87.5,
            target: 90.0,
            trend: 2.3,
            status: 'good'
          },
          {
            name: 'Energy Efficiency',
            current: 92.1,
            target: 95.0,
            trend: 0.8,
            status: 'excellent'
          },
          {
            name: 'Production Rate',
            current: 1456.7,
            target: 1500.0,
            trend: -1.2,
            status: 'warning'
          },
          {
            name: 'Quality Index',
            current: 98.2,
            target: 99.0,
            trend: -0.5,
            status: 'good'
          }
        ],
        distribution: [
          { name: 'Distillation', value: 35, color: '#8884d8' },
          { name: 'Reaction', value: 28, color: '#82ca9d' },
          { name: 'Separation', value: 22, color: '#ffc658' },
          { name: 'Utilities', value: 15, color: '#ff7300' }
        ],
        anomalies: [
          {
            asset: 'Distillation Column T-101',
            metric: 'Temperature',
            severity: 'High',
            detected_at: new Date(Date.now() - 2 * 3600000).toISOString(),
            confidence: 94.2
          },
          {
            asset: 'Heat Exchanger E-101',
            metric: 'Efficiency',
            severity: 'Medium',
            detected_at: new Date(Date.now() - 4 * 3600000).toISOString(),
            confidence: 78.5
          }
        ],
        predictions: [
          {
            asset: 'Reactor R-201',
            metric: 'Maintenance Required',
            predicted_date: new Date(Date.now() + 15 * 24 * 3600000).toISOString(),
            confidence: 85.3,
            impact: 'High'
          },
          {
            asset: 'Primary Clarifier PC-201',
            metric: 'Filter Replacement',
            predicted_date: new Date(Date.now() + 8 * 24 * 3600000).toISOString(),
            confidence: 92.1,
            impact: 'Medium'
          }
        ]
      };
    },
    { refetchInterval: 30000 }
  );

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleRefresh = () => {
    setLastUpdateTime(new Date());
    setSnackbar({ open: true, message: 'Analytics data refreshed successfully', severity: 'success' });
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(timeSeriesData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setSnackbar({ open: true, message: 'Analytics data exported successfully', severity: 'success' });
  };

  const handleAdvancedFeatures = () => {
    setAdvancedFeaturesOpen(true);
    setSnackbar({ open: true, message: 'Advanced features panel opened', severity: 'info' });
  };

  const handleFullScreen = () => {
    setFullScreenMode(true);
    // Request fullscreen for the entire document
    const element = document.documentElement;
    if (element.requestFullscreen) {
      element.requestFullscreen();
    }
    setSnackbar({ open: true, message: 'Chart opened in full screen mode', severity: 'info' });
  };

  const handleChartSettings = () => {
    setChartSettingsOpen(true);
    setSnackbar({ open: true, message: 'Chart settings panel opened - Configure chart display options', severity: 'info' });
  };

  // Listen for messages from AdvancedAnalyticsCharts component
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'openChartSettings') {
        handleChartSettings();
      } else if (event.data.type === 'openFullScreen') {
        handleFullScreen();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Auto-hide snackbar after 3 seconds
  useEffect(() => {
    if (snackbar.open) {
      const timer = setTimeout(() => {
        setSnackbar({ ...snackbar, open: false });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [snackbar.open, snackbar]);

  const handleInvestigate = (anomaly: any) => {
    setSelectedAnomaly(anomaly);
    setInvestigateDialogOpen(true);
  };

  const getKPIColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'success';
      case 'good': return 'info';
      case 'warning': return 'warning';
      case 'critical': return 'error';
      default: return 'default';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'High': return 'error';
      case 'Medium': return 'warning';
      case 'Low': return 'success';
      default: return 'default';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderChart = () => {
    // Use real-time WebSocket data if connected and available, otherwise fallback to mock data
    const dataToRender = wsConnected && realtimeData.length > 0 ? realtimeData : timeSeriesData;
    
    if (!dataToRender) return null;

    const chartData = dataToRender.map(item => ({
      ...item,
      time: item.time || formatTimestamp(item.timestamp)
    }));

    switch (chartType) {
      case 'area':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="temperature" stackId="1" stroke="#8884d8" fill="#8884d8" />
              <Area type="monotone" dataKey="pressure" stackId="1" stroke="#82ca9d" fill="#82ca9d" />
            </AreaChart>
          </ResponsiveContainer>
        );
      
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData.slice(-10)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="efficiency" fill="#8884d8" />
              <Bar dataKey="power_consumption" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        );
      
      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <ScatterChart data={chartData}>
              <CartesianGrid />
              <XAxis dataKey="temperature" name="Temperature" unit="°C" />
              <YAxis dataKey="efficiency" name="Efficiency" unit="%" />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} />
              <Scatter name="Temperature vs Efficiency" data={chartData} fill="#8884d8" />
            </ScatterChart>
          </ResponsiveContainer>
        );
      
      default: // line chart
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="temperature" stroke="#8884d8" strokeWidth={2} />
              <Line type="monotone" dataKey="pressure" stroke="#82ca9d" strokeWidth={2} />
              <Line type="monotone" dataKey="flow_rate" stroke="#ffc658" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Analytics & Insights</Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControlLabel
            control={
              <Switch 
                checked={realTimeEnabled}
                onChange={(e) => setRealTimeEnabled(e.target.checked)}
                color="primary"
              />
            }
            label="Real-time"
          />
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRefresh}>
            Refresh
          </Button>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExport}>
            Export
          </Button>
        </Box>
      </Box>

      {/* Control Panel */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Asset</InputLabel>
              <Select
                value={selectedAsset}
                label="Asset"
                onChange={(e) => setSelectedAsset(e.target.value)}
              >
                <MenuItem value="all">All Assets</MenuItem>
                <MenuItem value="UNIT_001">Distillation Column T-101</MenuItem>
                <MenuItem value="UNIT_002">Heat Exchanger E-101</MenuItem>
                <MenuItem value="UNIT_003">Reactor R-201</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Time Range</InputLabel>
              <Select
                value={timeRange}
                label="Time Range"
                onChange={(e) => setTimeRange(e.target.value)}
              >
                <MenuItem value="24h">Last 24 Hours</MenuItem>
                <MenuItem value="7d">Last 7 Days</MenuItem>
                <MenuItem value="30d">Last 30 Days</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Chart Type</InputLabel>
              <Select
                value={chartType}
                label="Chart Type"
                onChange={(e) => setChartType(e.target.value)}
              >
                <MenuItem value="line">Line Chart</MenuItem>
                <MenuItem value="area">Area Chart</MenuItem>
                <MenuItem value="bar">Bar Chart</MenuItem>
                <MenuItem value="scatter">Scatter Plot</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button 
              variant="contained" 
              startIcon={<FilterIcon />}
              fullWidth
              onClick={handleAdvancedFeatures}
            >
              Advanced Features
            </Button>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ width: '100%', typography: 'body1' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Live Data Stream" icon={<TimelineIcon />} />
            <Tab label="Real-time Monitoring" icon={<AnalyticsIcon />} />
            <Tab label="Advanced Analytics" icon={<ShowChartIcon />} />
            <Tab label="KPI Dashboard" icon={<AssessmentIcon />} />
            <Tab label="Predictive Analytics" icon={<TrendingUpIcon />} />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <Box sx={{ mt: -3 }}>
            <RealTimeDataMonitor />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6">
                      Real-time Process Data
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {realTimeEnabled && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: wsConnected ? 'success.main' : 'error.main',
                              animation: wsConnected ? 'pulse 2s infinite' : 'none'
                            }}
                          />
                          <Typography variant="body2" color={wsConnected ? "success.main" : "error.main"}>
                            {wsConnected ? 'Live' : 'Disconnected'}
                          </Typography>
                        </Box>
                      )}
                      <Typography variant="body2" color="text.secondary">
                        {(wsConnected && realtimeData.length > 0 ? realtimeData.length : timeSeriesData?.length) || 0} data points
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Last update: {lastUpdateTime.toLocaleTimeString()}
                      </Typography>
                    </Box>
                  </Box>
                  {timeSeriesLoading ? (
                    <LinearProgress />
                  ) : (
                    renderChart()
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Current Values */}
            <Grid item xs={12}>
              <Grid container spacing={2}>
                {(() => {
                  const dataToUse = wsConnected && realtimeData.length > 0 ? realtimeData : timeSeriesData;
                  return dataToUse && dataToUse.length > 0 && (
                    ['temperature', 'pressure', 'flow_rate', 'efficiency'].map((metric) => {
                      const latestValue = dataToUse[dataToUse.length - 1][metric as keyof typeof dataToUse[0]];
                      const previousValue = dataToUse[dataToUse.length - 2]?.[metric as keyof typeof dataToUse[0]] || latestValue;
                      const change = ((latestValue as number) - (previousValue as number));
                      const isUp = change > 0;
                    
                    return (
                      <Grid item xs={12} sm={6} md={3} key={metric}>
                        <Card>
                          <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <Box>
                                <Typography color="textSecondary" gutterBottom variant="body2">
                                  {metric.replace('_', ' ').toUpperCase()}
                                </Typography>
                                <Typography variant="h6">
                                  {typeof latestValue === 'number' ? latestValue.toFixed(1) : latestValue}
                                  {metric === 'temperature' && '°C'}
                                  {metric === 'pressure' && ' bar'}
                                  {metric === 'flow_rate' && ' L/min'}
                                  {metric === 'efficiency' && '%'}
                                </Typography>
                              </Box>
                              <Box sx={{ display: 'flex', alignItems: 'center', color: isUp ? 'success.main' : 'error.main' }}>
                                {isUp ? <TrendingUpIcon /> : <TrendingDownIcon />}
                                <Typography variant="body2" sx={{ ml: 0.5 }}>
                                  {Math.abs(change).toFixed(1)}
                                </Typography>
                              </Box>
                            </Box>
                          </CardContent>
                        </Card>
                      </Grid>
                    );
                  })
                  );
                })()}
              </Grid>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Advanced Analytics - Oil & Gas Operations
            </Typography>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Metric Type</InputLabel>
                  <Select
                    value={selectedMetric}
                    label="Metric Type"
                    onChange={(e) => setSelectedMetric(e.target.value)}
                  >
                    <MenuItem value="emissions">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EmissionsIcon />
                        Emissions
                      </Box>
                    </MenuItem>
                    <MenuItem value="efficiency">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EfficiencyIcon />
                        Efficiency
                      </Box>
                    </MenuItem>
                    <MenuItem value="water_quality">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <WaterIcon />
                        Water Quality
                      </Box>
                    </MenuItem>
                    <MenuItem value="production">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ProductionIcon />
                        Production
                      </Box>
                    </MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Time Range</InputLabel>
                  <Select
                    value={timeRange}
                    label="Time Range"
                    onChange={(e) => setTimeRange(e.target.value)}
                  >
                    <MenuItem value="1h">Last Hour</MenuItem>
                    <MenuItem value="4h">Last 4 Hours</MenuItem>
                    <MenuItem value="24h">Last 24 Hours</MenuItem>
                    <MenuItem value="7d">Last 7 Days</MenuItem>
                    <MenuItem value="30d">Last 30 Days</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>
          <AdvancedAnalyticsCharts selectedMetric={selectedMetric} timeRange={timeRange} />
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Grid container spacing={3}>
            {/* KPI Cards */}
            <Grid item xs={12}>
              <Grid container spacing={2}>
                {analyticsMetrics?.kpis.map((kpi, index) => (
                  <Grid item xs={12} sm={6} md={3} key={index}>
                    <Card>
                      <CardContent>
                        <Typography color="textSecondary" gutterBottom variant="body2">
                          {kpi.name}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography variant="h5">
                            {kpi.current.toFixed(1)}
                            {kpi.name.includes('Rate') ? '' : '%'}
                          </Typography>
                          <Chip 
                            label={kpi.status.toUpperCase()} 
                            color={getKPIColor(kpi.status) as any}
                            size="small"
                          />
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Target: {kpi.target.toFixed(1)}{kpi.name.includes('Rate') ? '' : '%'}
                          </Typography>
                          <Box sx={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            ml: 'auto',
                            color: kpi.trend > 0 ? 'success.main' : 'error.main'
                          }}>
                            {kpi.trend > 0 ? <TrendingUpIcon fontSize="small" /> : <TrendingDownIcon fontSize="small" />}
                            <Typography variant="body2" sx={{ ml: 0.5 }}>
                              {Math.abs(kpi.trend).toFixed(1)}%
                            </Typography>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Grid>

            {/* Distribution Chart */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Production Distribution
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={analyticsMetrics?.distribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {analyticsMetrics?.distribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Performance Trends */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Performance Trends
                  </Typography>
                  <List>
                    {analyticsMetrics?.kpis.map((kpi, index) => (
                      <ListItem key={index}>
                        <ListItemIcon>
                          {kpi.trend > 0 ? 
                            <TrendingUpIcon color="success" /> : 
                            <TrendingDownIcon color="error" />
                          }
                        </ListItemIcon>
                        <ListItemText
                          primary={kpi.name}
                          secondary={`${kpi.trend > 0 ? '+' : ''}${kpi.trend.toFixed(1)}% vs last period`}
                        />
                        <Chip 
                          label={kpi.status} 
                          color={getKPIColor(kpi.status) as any}
                          size="small"
                        />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Alert severity="info" sx={{ mb: 2 }}>
                Predictive analytics uses machine learning algorithms to forecast equipment failures and optimize maintenance schedules.
              </Alert>
            </Grid>

            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Detected Anomalies
                  </Typography>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Asset</TableCell>
                          <TableCell>Metric</TableCell>
                          <TableCell>Severity</TableCell>
                          <TableCell>Confidence</TableCell>
                          <TableCell>Detected</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {analyticsMetrics?.anomalies.map((anomaly, index) => (
                          <TableRow key={index}>
                            <TableCell>{anomaly.asset}</TableCell>
                            <TableCell>{anomaly.metric}</TableCell>
                            <TableCell>
                              <Chip 
                                label={anomaly.severity}
                                color={getSeverityColor(anomaly.severity) as any}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>{anomaly.confidence.toFixed(1)}%</TableCell>
                            <TableCell>
                              {formatDistanceToNow(new Date(anomaly.detected_at), { addSuffix: true })}
                            </TableCell>
                            <TableCell>
                              <Button size="small" variant="outlined" onClick={() => handleInvestigate(anomaly)}>
                                Investigate
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Maintenance Predictions */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Maintenance Predictions
                  </Typography>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Asset</TableCell>
                          <TableCell>Prediction</TableCell>
                          <TableCell>Predicted Date</TableCell>
                          <TableCell>Confidence</TableCell>
                          <TableCell>Impact</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {analyticsMetrics?.predictions.map((prediction, index) => (
                          <TableRow key={index}>
                            <TableCell>{prediction.asset}</TableCell>
                            <TableCell>{prediction.metric}</TableCell>
                            <TableCell>
                              {new Date(prediction.predicted_date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>{prediction.confidence.toFixed(1)}%</TableCell>
                            <TableCell>
                              <Chip 
                                label={prediction.impact}
                                color={prediction.impact === 'High' ? 'error' : 'warning'}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Button size="small" variant="contained">
                                Schedule
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Predictive Model Performance */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Predictive Model Performance
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="h4" color="primary">94.2%</Typography>
                        <Typography variant="body2">Model Accuracy</Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="h4" color="success.main">15</Typography>
                        <Typography variant="body2">Predictions Made</Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="h4" color="warning.main">3</Typography>
                        <Typography variant="body2">High Priority</Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="h4" color="info.main">7d</Typography>
                        <Typography variant="body2">Avg Lead Time</Typography>
                      </Paper>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>
      </Paper>

      {/* Snackbar for notifications */}
      <Box component="div" sx={{ 
        position: 'fixed', 
        bottom: 16, 
        left: 16, 
        zIndex: 1300,
        display: snackbar.open ? 'block' : 'none',
        backgroundColor: snackbar.severity === 'success' ? '#4caf50' : snackbar.severity === 'error' ? '#f44336' : '#2196f3',
        color: 'white',
        padding: 2,
        borderRadius: 1,
        boxShadow: 3,
        maxWidth: 400
      }}>
        <Typography variant="body2">
          {snackbar.message}
        </Typography>
      </Box>
    </Box>
  );
};

export default Analytics;