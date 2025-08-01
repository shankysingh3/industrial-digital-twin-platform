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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  LinearProgress,
  Tooltip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Settings as SettingsIcon,
  Timeline as TimelineIcon,
  TrendingUp as TrendingUpIcon,
  Error as ErrorIcon,
  CheckCircle as SuccessIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Refresh as RefreshIcon,
  Fullscreen as FullscreenIcon
} from '@mui/icons-material';

interface PipelineNode {
  id: string;
  name: string;
  type: 'source' | 'processor' | 'topic' | 'consumer';
  status: 'running' | 'stopped' | 'error' | 'warning';
  throughput: number;
  position: { x: number; y: number };
  connections: string[];
  metrics: {
    messagesProcessed: number;
    bytesProcessed: string;
    averageLatency: number;
    errorRate: number;
  };
}

interface PipelineFlow {
  name: string;
  description: string;
  nodes: PipelineNode[];
  status: 'active' | 'paused' | 'error';
}

const DataPipelineVisualization: React.FC = () => {
  const [selectedFlow, setSelectedFlow] = useState<string>('oil-gas-primary');
  const [flows, setFlows] = useState<PipelineFlow[]>([]);
  const [selectedNode, setSelectedNode] = useState<PipelineNode | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Mock pipeline flows for oil & gas operations
  const mockFlows: PipelineFlow[] = [
    {
      name: 'oil-gas-primary',
      description: 'Primary Oil & Gas Data Processing Pipeline',
      status: 'active',
      nodes: [
        {
          id: 'scada-source',
          name: 'SCADA System',
          type: 'source',
          status: 'running',
          throughput: 1247.5,
          position: { x: 50, y: 150 },
          connections: ['nifi-http-collector'],
          metrics: {
            messagesProcessed: 124750,
            bytesProcessed: '2.3 GB',
            averageLatency: 12,
            errorRate: 0.1
          }
        },
        {
          id: 'opc-ua-source',
          name: 'OPC UA Server',
          type: 'source',
          status: 'running',
          throughput: 3421.2,
          position: { x: 50, y: 250 },
          connections: ['nifi-opc-reader'],
          metrics: {
            messagesProcessed: 342120,
            bytesProcessed: '5.2 GB',
            averageLatency: 8,
            errorRate: 0.05
          }
        },
        {
          id: 'modbus-source',
          name: 'Modbus Devices',
          type: 'source',
          status: 'warning',
          throughput: 856.3,
          position: { x: 50, y: 350 },
          connections: ['nifi-modbus-reader'],
          metrics: {
            messagesProcessed: 85630,
            bytesProcessed: '1.1 GB',
            averageLatency: 45,
            errorRate: 2.3
          }
        },
        {
          id: 'nifi-http-collector',
          name: 'HTTP Data Collector',
          type: 'processor',
          status: 'running',
          throughput: 1247.5,
          position: { x: 300, y: 150 },
          connections: ['nifi-json-transformer'],
          metrics: {
            messagesProcessed: 124750,
            bytesProcessed: '2.3 GB',
            averageLatency: 15,
            errorRate: 0.1
          }
        },
        {
          id: 'nifi-opc-reader',
          name: 'OPC UA Reader',
          type: 'processor',
          status: 'running',
          throughput: 3421.2,
          position: { x: 300, y: 250 },
          connections: ['nifi-json-transformer'],
          metrics: {
            messagesProcessed: 342120,
            bytesProcessed: '5.2 GB',
            averageLatency: 18,
            errorRate: 0.05
          }
        },
        {
          id: 'nifi-modbus-reader',
          name: 'Modbus TCP Reader',
          type: 'processor',
          status: 'error',
          throughput: 0,
          position: { x: 300, y: 350 },
          connections: ['nifi-json-transformer'],
          metrics: {
            messagesProcessed: 0,
            bytesProcessed: '0 B',
            averageLatency: 0,
            errorRate: 100
          }
        },
        {
          id: 'nifi-json-transformer',
          name: 'JSON Transformer',
          type: 'processor',
          status: 'running',
          throughput: 4668.7,
          position: { x: 550, y: 250 },
          connections: ['kafka-sensor-topic', 'kafka-alerts-topic'],
          metrics: {
            messagesProcessed: 466870,
            bytesProcessed: '6.8 GB',
            averageLatency: 22,
            errorRate: 0.2
          }
        },
        {
          id: 'kafka-sensor-topic',
          name: 'sensor-data',
          type: 'topic',
          status: 'running',
          throughput: 4200.5,
          position: { x: 800, y: 150 },
          connections: ['analytics-consumer', 'archival-consumer'],
          metrics: {
            messagesProcessed: 420050,
            bytesProcessed: '6.1 GB',
            averageLatency: 5,
            errorRate: 0
          }
        },
        {
          id: 'kafka-alerts-topic',
          name: 'alerts',
          type: 'topic',
          status: 'running',
          throughput: 468.2,
          position: { x: 800, y: 250 },
          connections: ['alert-processor'],
          metrics: {
            messagesProcessed: 46820,
            bytesProcessed: '234 MB',
            averageLatency: 3,
            errorRate: 0
          }
        },
        {
          id: 'analytics-consumer',
          name: 'Analytics Engine',
          type: 'consumer',
          status: 'running',
          throughput: 4200.5,
          position: { x: 1050, y: 100 },
          connections: [],
          metrics: {
            messagesProcessed: 420050,
            bytesProcessed: '6.1 GB',
            averageLatency: 8,
            errorRate: 0.1
          }
        },
        {
          id: 'archival-consumer',
          name: 'Data Archival',
          type: 'consumer',
          status: 'running',
          throughput: 4200.5,
          position: { x: 1050, y: 200 },
          connections: [],
          metrics: {
            messagesProcessed: 420050,
            bytesProcessed: '6.1 GB',
            averageLatency: 25,
            errorRate: 0
          }
        },
        {
          id: 'alert-processor',
          name: 'Alert Handler',
          type: 'consumer',
          status: 'running',
          throughput: 468.2,
          position: { x: 1050, y: 300 },
          connections: [],
          metrics: {
            messagesProcessed: 46820,
            bytesProcessed: '234 MB',
            averageLatency: 12,
            errorRate: 0.5
          }
        }
      ]
    },
    {
      name: 'emissions-monitoring',
      description: 'Environmental Emissions Monitoring Pipeline',
      status: 'active',
      nodes: [
        {
          id: 'emissions-sensors',
          name: 'Emissions Sensors',
          type: 'source',
          status: 'running',
          throughput: 234.7,
          position: { x: 50, y: 200 },
          connections: ['nifi-emissions-collector'],
          metrics: {
            messagesProcessed: 23470,
            bytesProcessed: '456 MB',
            averageLatency: 10,
            errorRate: 0.2
          }
        },
        {
          id: 'nifi-emissions-collector',
          name: 'Emissions Data Collector',
          type: 'processor',
          status: 'running',
          throughput: 234.7,
          position: { x: 350, y: 200 },
          connections: ['nifi-emissions-validator'],
          metrics: {
            messagesProcessed: 23470,
            bytesProcessed: '456 MB',
            averageLatency: 15,
            errorRate: 0.2
          }
        },
        {
          id: 'nifi-emissions-validator',
          name: 'Emissions Validator',
          type: 'processor',
          status: 'running',
          throughput: 234.7,
          position: { x: 550, y: 200 },
          connections: ['kafka-emissions-topic'],
          metrics: {
            messagesProcessed: 23470,
            bytesProcessed: '456 MB',
            averageLatency: 8,
            errorRate: 0
          }
        },
        {
          id: 'kafka-emissions-topic',
          name: 'emissions-data',
          type: 'topic',
          status: 'running',
          throughput: 234.7,
          position: { x: 750, y: 200 },
          connections: ['esg-reporting'],
          metrics: {
            messagesProcessed: 23470,
            bytesProcessed: '456 MB',
            averageLatency: 3,
            errorRate: 0
          }
        },
        {
          id: 'esg-reporting',
          name: 'ESG Reporting',
          type: 'consumer',
          status: 'running',
          throughput: 234.7,
          position: { x: 950, y: 200 },
          connections: [],
          metrics: {
            messagesProcessed: 23470,
            bytesProcessed: '456 MB',
            averageLatency: 35,
            errorRate: 0
          }
        }
      ]
    }
  ];

  useEffect(() => {
    setFlows(mockFlows);
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        // Simulate real-time updates
        setFlows(prev => prev.map(flow => ({
          ...flow,
          nodes: flow.nodes.map(node => ({
            ...node,
            throughput: node.throughput * (0.9 + Math.random() * 0.2),
            metrics: {
              ...node.metrics,
              messagesProcessed: node.metrics.messagesProcessed + Math.floor(node.throughput * 5),
              averageLatency: Math.max(1, node.metrics.averageLatency + (Math.random() - 0.5) * 2)
            }
          }))
        })));
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const getNodeColor = (status: string) => {
    switch (status) {
      case 'running': return '#4caf50';
      case 'warning': return '#ff9800';
      case 'error': return '#f44336';
      case 'stopped': return '#757575';
      default: return '#2196f3';
    }
  };

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'source': return '📡';
      case 'processor': return '⚙️';
      case 'topic': return '📊';
      case 'consumer': return '📈';
      default: return '🔗';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running': return <SuccessIcon color="success" />;
      case 'warning': return <WarningIcon color="warning" />;
      case 'error': return <ErrorIcon color="error" />;
      case 'stopped': return <PauseIcon color="disabled" />;
      default: return <InfoIcon />;
    }
  };

  const getThroughputColor = (throughput: number) => {
    if (throughput > 3000) return 'success';
    if (throughput > 1000) return 'warning';
    if (throughput > 0) return 'info';
    return 'error';
  };

  const currentFlow = flows.find(f => f.name === selectedFlow);

  const renderPipelineFlow = () => {
    if (!currentFlow) return null;

    return (
      <Box sx={{ position: 'relative', height: 500, overflow: 'auto', border: '1px solid #ddd', borderRadius: 1 }}>
        <svg width="1200" height="400" style={{ position: 'absolute', top: 0, left: 0, zIndex: 1 }}>
          {/* Render connections */}
          {currentFlow.nodes.map(node =>
            node.connections.map(targetId => {
              const targetNode = currentFlow.nodes.find(n => n.id === targetId);
              if (!targetNode) return null;
              
              return (
                <line
                  key={`${node.id}-${targetId}`}
                  x1={node.position.x + 100}
                  y1={node.position.y + 30}
                  x2={targetNode.position.x}
                  y2={targetNode.position.y + 30}
                  stroke={getNodeColor(node.status)}
                  strokeWidth="2"
                  strokeDasharray={node.status === 'error' ? '5,5' : 'none'}
                  markerEnd="url(#arrowhead)"
                />
              );
            })
          )}
          
          {/* Arrow marker */}
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" 
                    refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#666" />
            </marker>
          </defs>
        </svg>

        {/* Render nodes */}
        {currentFlow.nodes.map(node => (
          <Card
            key={node.id}
            sx={{
              position: 'absolute',
              left: node.position.x,
              top: node.position.y,
              width: 200,
              minHeight: 80,
              zIndex: 2,
              cursor: 'pointer',
              border: `2px solid ${getNodeColor(node.status)}`,
              '&:hover': {
                boxShadow: 4,
                transform: 'scale(1.02)'
              }
            }}
            onClick={() => {
              setSelectedNode(node);
              setDetailsOpen(true);
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <span style={{ fontSize: 16 }}>{getNodeIcon(node.type)}</span>
                {getStatusIcon(node.status)}
                <Typography variant="body2" fontWeight="bold" sx={{ fontSize: 12 }}>
                  {node.name}
                </Typography>
              </Box>
              
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Throughput
                </Typography>
                <Typography variant="body2" color={getThroughputColor(node.throughput)}>
                  {node.throughput.toFixed(1)}/s
                </Typography>
              </Box>

              <LinearProgress
                variant="determinate"
                value={Math.min((node.throughput / 5000) * 100, 100)}
                color={getThroughputColor(node.throughput) as any}
                sx={{ height: 4, borderRadius: 2 }}
              />
            </CardContent>
          </Card>
        ))}
      </Box>
    );
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Data Pipeline Visualization</Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Pipeline Flow</InputLabel>
            <Select
              value={selectedFlow}
              label="Pipeline Flow"
              onChange={(e) => setSelectedFlow(e.target.value)}
            >
              {flows.map(flow => (
                <MenuItem key={flow.name} value={flow.name}>
                  <Box>
                    <Typography variant="body2">{flow.description}</Typography>
                    <Chip 
                      label={flow.status} 
                      size="small" 
                      color={flow.status === 'active' ? 'success' : 'warning'} 
                    />
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button variant="outlined" startIcon={<RefreshIcon />}>
            Refresh
          </Button>
          <Button 
            variant="outlined" 
            startIcon={<FullscreenIcon />}
            onClick={() => {
              // Enter fullscreen mode
              const element = document.documentElement;
              if (element.requestFullscreen) {
                element.requestFullscreen();
              }
            }}
          >
            Full Screen
          </Button>
        </Box>
      </Box>

      {currentFlow && (
        <>
          <Alert 
            severity={currentFlow.status === 'active' ? 'success' : 'warning'} 
            sx={{ mb: 2 }}
          >
            Pipeline Status: <strong>{currentFlow.status.toUpperCase()}</strong> - {currentFlow.description}
          </Alert>

          {/* Pipeline Statistics */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Nodes
                  </Typography>
                  <Typography variant="h6">
                    {currentFlow.nodes.length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Running Nodes
                  </Typography>
                  <Typography variant="h6" color="success.main">
                    {currentFlow.nodes.filter(n => n.status === 'running').length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Throughput
                  </Typography>
                  <Typography variant="h6">
                    {currentFlow.nodes.reduce((sum, n) => sum + n.throughput, 0).toFixed(0)}/s
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Error Nodes
                  </Typography>
                  <Typography variant="h6" color="error.main">
                    {currentFlow.nodes.filter(n => n.status === 'error').length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Pipeline Flow Visualization */}
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Data Flow Diagram
            </Typography>
            {renderPipelineFlow()}
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Click on any node to view detailed metrics and configuration
            </Typography>
          </Paper>
        </>
      )}

      {/* Node Details Dialog */}
      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Node Details: {selectedNode?.name}
        </DialogTitle>
        <DialogContent>
          {selectedNode && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Performance Metrics</Typography>
                <Paper sx={{ p: 2 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Messages Processed</Typography>
                      <Typography variant="h6">{selectedNode.metrics.messagesProcessed.toLocaleString()}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Data Processed</Typography>
                      <Typography variant="h6">{selectedNode.metrics.bytesProcessed}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Avg Latency</Typography>
                      <Typography variant="h6">{selectedNode.metrics.averageLatency.toFixed(1)}ms</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Error Rate</Typography>
                      <Typography variant="h6" color={selectedNode.metrics.errorRate > 1 ? 'error' : 'success'}>
                        {selectedNode.metrics.errorRate.toFixed(2)}%
                      </Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Node Information</Typography>
                <Paper sx={{ p: 2 }}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Node Type</Typography>
                    <Chip label={selectedNode.type} variant="outlined" />
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Status</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getStatusIcon(selectedNode.status)}
                      <Chip 
                        label={selectedNode.status.toUpperCase()} 
                        color={getNodeColor(selectedNode.status) === '#4caf50' ? 'success' : 'error'} 
                        size="small" 
                      />
                    </Box>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Current Throughput</Typography>
                    <Typography variant="h6">{selectedNode.throughput.toFixed(1)} messages/sec</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Connections</Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                      {selectedNode.connections.length > 0 ? (
                        selectedNode.connections.map(conn => (
                          <Chip key={conn} label={conn} size="small" variant="outlined" />
                        ))
                      ) : (
                        <Typography variant="body2" color="text.secondary">No outgoing connections</Typography>
                      )}
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
          <Button variant="contained" startIcon={<SettingsIcon />}>
            Configure
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DataPipelineVisualization;