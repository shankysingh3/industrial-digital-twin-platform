import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  Chip,
  Alert,
  LinearProgress,
  Switch,
  FormControlLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Timeline as TimelineIcon,
  Speed as SpeedIcon,
  Warning as WarningIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Pause as PauseIcon,
  PlayArrow as PlayIcon,
  Visibility as ViewIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Remove as StableIcon
} from '@mui/icons-material';

interface SensorReading {
  asset_id: string;
  sensor_type: string;
  value: number;
  unit: string;
  timestamp: string;
  quality: string;
}

interface AssetMetrics {
  asset_id: string;
  last_reading: SensorReading;
  readings_count: number;
  avg_value: number;
  min_value: number;
  max_value: number;
  trend: 'up' | 'down' | 'stable';
  status: 'normal' | 'warning' | 'critical';
  last_updated: string;
}

interface ConnectionStats {
  connected: boolean;
  messages_received: number;
  connection_time: string;
  reconnect_count: number;
  last_message_time: string;
}

const RealTimeDataMonitor: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [autoConnect, setAutoConnect] = useState(true);
  const [sensorReadings, setSensorReadings] = useState<SensorReading[]>([]);
  const [assetMetrics, setAssetMetrics] = useState<AssetMetrics[]>([]);
  const [connectionStats, setConnectionStats] = useState<ConnectionStats>({
    connected: false,
    messages_received: 0,
    connection_time: '',
    reconnect_count: 0,
    last_message_time: ''
  });
  const [selectedAsset, setSelectedAsset] = useState<AssetMetrics | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Mock WebSocket connection simulation
  useEffect(() => {
    if (autoConnect) {
      const simulateConnection = () => {
        setIsConnected(true);
        setConnectionStats(prev => ({
          ...prev,
          connected: true,
          connection_time: new Date().toISOString()
        }));

        // Simulate receiving real-time sensor data
        const interval = setInterval(() => {
          const assets = ['UNIT_001', 'UNIT_002', 'UNIT_003', 'UNIT_004', 'PUMP_001', 'COMP_001'];
          const sensorTypes = [
            { type: 'temperature', unit: '°C', base: 85, variance: 15 },
            { type: 'pressure', unit: 'bar', base: 45, variance: 10 },
            { type: 'flow_rate', unit: 'L/min', base: 120, variance: 25 },
            { type: 'vibration', unit: 'mm/s', base: 2.5, variance: 1.5 },
            { type: 'efficiency', unit: '%', base: 88, variance: 8 }
          ];

          const randomAsset = assets[Math.floor(Math.random() * assets.length)];
          const randomSensor = sensorTypes[Math.floor(Math.random() * sensorTypes.length)];
          
          const value = randomSensor.base + (Math.random() - 0.5) * randomSensor.variance;
          const quality = Math.random() > 0.95 ? 'warning' : 'good';

          const newReading: SensorReading = {
            asset_id: randomAsset,
            sensor_type: randomSensor.type,
            value: parseFloat(value.toFixed(2)),
            unit: randomSensor.unit,
            timestamp: new Date().toISOString(),
            quality
          };

          setSensorReadings(prev => [newReading, ...prev.slice(0, 49)]); // Keep last 50 readings

          setConnectionStats(prev => ({
            ...prev,
            messages_received: prev.messages_received + 1,
            last_message_time: new Date().toISOString()
          }));

          // Update asset metrics
          setAssetMetrics(prev => {
            const existing = prev.find(a => a.asset_id === randomAsset);
            if (existing) {
              const readings_count = existing.readings_count + 1;
              const new_avg = (existing.avg_value * existing.readings_count + value) / readings_count;
              const trend = value > existing.avg_value ? 'up' : value < existing.avg_value ? 'down' : 'stable';
              
              let status: 'normal' | 'warning' | 'critical' = 'normal';
              if (randomSensor.type === 'temperature' && value > 95) status = 'critical';
              else if (randomSensor.type === 'temperature' && value > 90) status = 'warning';
              else if (randomSensor.type === 'pressure' && value > 55) status = 'critical';
              else if (randomSensor.type === 'pressure' && value > 50) status = 'warning';
              else if (quality === 'warning') status = 'warning';

              return prev.map(a => 
                a.asset_id === randomAsset 
                  ? {
                      ...a,
                      last_reading: newReading,
                      readings_count,
                      avg_value: new_avg,
                      min_value: Math.min(a.min_value, value),
                      max_value: Math.max(a.max_value, value),
                      trend,
                      status,
                      last_updated: new Date().toISOString()
                    }
                  : a
              );
            } else {
              return [...prev, {
                asset_id: randomAsset,
                last_reading: newReading,
                readings_count: 1,
                avg_value: value,
                min_value: value,
                max_value: value,
                trend: 'stable' as const,
                status: 'normal' as const,
                last_updated: new Date().toISOString()
              }];
            }
          });
        }, 2000); // New reading every 2 seconds

        return () => clearInterval(interval);
      };

      const cleanup = simulateConnection();
      return cleanup;
    } else {
      setIsConnected(false);
      setConnectionStats(prev => ({ ...prev, connected: false }));
    }
  }, [autoConnect]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'success';
      case 'warning': return 'warning';
      case 'critical': return 'error';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'normal': return <SuccessIcon color="success" />;
      case 'warning': return <WarningIcon color="warning" />;
      case 'critical': return <ErrorIcon color="error" />;
      default: return <PauseIcon />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUpIcon color="error" />;
      case 'down': return <TrendingDownIcon color="primary" />;
      case 'stable': return <StableIcon color="success" />;
      default: return <StableIcon />;
    }
  };

  const getQualityColor = (quality: string) => {
    return quality === 'good' ? 'success' : 'warning';
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getDataRate = () => {
    const now = Date.now();
    const recentReadings = sensorReadings.filter(r => 
      new Date(r.timestamp).getTime() > now - 60000 // Last minute
    );
    return recentReadings.length;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Real-Time Data Monitor</Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControlLabel
            control={
              <Switch
                checked={autoConnect}
                onChange={(e) => setAutoConnect(e.target.checked)}
                color="primary"
              />
            }
            label="Auto Connect"
          />
          <Chip
            icon={isConnected ? <SuccessIcon /> : <ErrorIcon />}
            label={isConnected ? 'Connected' : 'Disconnected'}
            color={isConnected ? 'success' : 'error'}
          />
        </Box>
      </Box>

      {/* Connection Status */}
      <Alert 
        severity={isConnected ? 'success' : 'warning'} 
        sx={{ mb: 3 }}
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() => setAutoConnect(!autoConnect)}
            startIcon={autoConnect ? <PauseIcon /> : <PlayIcon />}
          >
            {autoConnect ? 'Disconnect' : 'Connect'}
          </Button>
        }
      >
        WebSocket Status: <strong>{isConnected ? 'CONNECTED' : 'DISCONNECTED'}</strong>
        {isConnected && (
          <>
            {' | '}Messages Received: <strong>{connectionStats.messages_received}</strong>
            {' | '}Data Rate: <strong>{getDataRate()}/min</strong>
          </>
        )}
      </Alert>

      {/* Real-time Metrics */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <TimelineIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Active Assets
                  </Typography>
                  <Typography variant="h4">
                    {assetMetrics.length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <SpeedIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Data Rate
                  </Typography>
                  <Typography variant="h4">
                    {getDataRate()}/min
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <WarningIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Warnings
                  </Typography>
                  <Typography variant="h4">
                    {assetMetrics.filter(a => a.status === 'warning').length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <ErrorIcon sx={{ fontSize: 40, color: 'error.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Critical
                  </Typography>
                  <Typography variant="h4">
                    {assetMetrics.filter(a => a.status === 'critical').length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Asset Metrics Table */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Asset Metrics
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Asset ID</TableCell>
                    <TableCell>Last Reading</TableCell>
                    <TableCell>Value</TableCell>
                    <TableCell>Trend</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Count</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {assetMetrics.map((asset) => (
                    <TableRow key={asset.asset_id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {asset.asset_id}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Typography variant="body2">
                            {asset.last_reading.sensor_type}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatTimestamp(asset.last_reading.timestamp)}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2">
                            {asset.last_reading.value} {asset.last_reading.unit}
                          </Typography>
                          <Chip
                            label={asset.last_reading.quality}
                            size="small"
                            color={getQualityColor(asset.last_reading.quality) as any}
                          />
                        </Box>
                      </TableCell>
                      <TableCell>
                        {getTrendIcon(asset.trend)}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {getStatusIcon(asset.status)}
                          <Chip
                            label={asset.status.toUpperCase()}
                            size="small"
                            color={getStatusColor(asset.status) as any}
                          />
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {asset.readings_count}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => {
                            setSelectedAsset(asset);
                            setDetailsOpen(true);
                          }}
                        >
                          <ViewIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            {assetMetrics.length === 0 && (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography color="text.secondary">
                  No asset data received yet. {!isConnected && 'Enable auto-connect to start receiving data.'}
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Recent Messages */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 2, height: 500, overflow: 'auto' }}>
            <Typography variant="h6" gutterBottom>
              Recent Sensor Readings
            </Typography>
            {sensorReadings.map((reading, index) => (
              <Card key={index} sx={{ mb: 1, p: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="body2" fontWeight="bold">
                      {reading.asset_id}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {reading.sensor_type}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="body2">
                      {reading.value} {reading.unit}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatTimestamp(reading.timestamp)}
                    </Typography>
                  </Box>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={Math.min((reading.value / 100) * 100, 100)}
                  color={getQualityColor(reading.quality) as any}
                  sx={{ mt: 0.5, height: 3 }}
                />
              </Card>
            ))}
            {sensorReadings.length === 0 && (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography color="text.secondary">
                  No recent readings available.
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Asset Details Dialog */}
      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Asset Details: {selectedAsset?.asset_id}
        </DialogTitle>
        <DialogContent>
          {selectedAsset && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Statistics</Typography>
                <Paper sx={{ p: 2 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Readings Count</Typography>
                      <Typography variant="h6">{selectedAsset.readings_count}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Average Value</Typography>
                      <Typography variant="h6">{selectedAsset.avg_value.toFixed(2)}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Min Value</Typography>
                      <Typography variant="h6">{selectedAsset.min_value.toFixed(2)}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Max Value</Typography>
                      <Typography variant="h6">{selectedAsset.max_value.toFixed(2)}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Current Status</Typography>
                <Paper sx={{ p: 2 }}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Status</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getStatusIcon(selectedAsset.status)}
                      <Chip 
                        label={selectedAsset.status.toUpperCase()} 
                        color={getStatusColor(selectedAsset.status) as any}
                      />
                    </Box>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Trend</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getTrendIcon(selectedAsset.trend)}
                      <Typography variant="body2">{selectedAsset.trend.toUpperCase()}</Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Last Updated</Typography>
                    <Typography variant="body2">{formatTimestamp(selectedAsset.last_updated)}</Typography>
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RealTimeDataMonitor;