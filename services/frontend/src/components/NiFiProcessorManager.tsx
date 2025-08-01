import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  CircularProgress,
  Tooltip,
  LinearProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Stop as StopIcon,
  Refresh as RefreshIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Settings as SettingsIcon,
  Assessment as StatsIcon,
  CloudUpload as UploadIcon,
  Timeline as TimelineIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  ExpandMore as ExpandMoreIcon
} from '@mui/icons-material';

interface NiFiProcessor {
  id: string;
  name: string;
  type: string;
  state: 'RUNNING' | 'STOPPED' | 'INVALID' | 'DISABLED';
  relationships: string[];
  properties: Record<string, any>;
  bulletinLevel: string;
  runStatus: string;
  validationErrors?: string[];
  activeThreadCount: number;
  terminatedThreadCount: number;
  inputCount: number;
  outputCount: number;
  bytesRead: number;
  bytesWritten: number;
  flowFilesReceived: number;
  flowFilesSent: number;
  readTime: string;
  writeTime: string;
  processingTime: string;
}

interface ProcessorTemplate {
  name: string;
  type: string;
  description: string;
  category: string;
  defaultProperties: Record<string, any>;
}

const NiFiProcessorManager: React.FC = () => {
  const [processors, setProcessors] = useState<NiFiProcessor[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedProcessor, setSelectedProcessor] = useState<NiFiProcessor | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [configProcessor, setConfigProcessor] = useState<NiFiProcessor | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'info' });
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Mock processor templates for oil & gas industry
  const processorTemplates: ProcessorTemplate[] = [
    {
      name: 'SCADA Data Collector',
      type: 'org.apache.nifi.processors.standard.InvokeHTTP',
      description: 'Collect data from SCADA systems via HTTP/REST API',
      category: 'Industrial IoT',
      defaultProperties: {
        'HTTP Method': 'GET',
        'Connection Timeout': '30 sec',
        'Read Timeout': '60 sec',
        'Include Date Header': 'true'
      }
    },
    {
      name: 'OPC UA Data Reader',
      type: 'org.apache.nifi.processors.opc.GetOPCData',
      description: 'Read real-time data from OPC UA servers',
      category: 'Industrial Protocols',
      defaultProperties: {
        'OPC Server Endpoint': 'opc.tcp://localhost:4840',
        'Security Policy': 'None',
        'Connection Timeout': '10 sec'
      }
    },
    {
      name: 'Modbus TCP Reader',
      type: 'org.apache.nifi.processors.modbus.GetModbus',
      description: 'Read data from Modbus TCP devices',
      category: 'Industrial Protocols',
      defaultProperties: {
        'Modbus Host': 'localhost',
        'Modbus Port': '502',
        'Unit ID': '1'
      }
    },
    {
      name: 'Kafka Publisher',
      type: 'org.apache.nifi.processors.kafka.pubsub.PublishKafka_2_6',
      description: 'Publish processed data to Kafka topics',
      category: 'Message Streaming',
      defaultProperties: {
        'Kafka Brokers': 'kafka:29092',
        'Topic Name': 'sensor-data',
        'Delivery Guarantee': '1'
      }
    },
    {
      name: 'JSON Transformer',
      type: 'org.apache.nifi.processors.standard.JoltTransformJSON',
      description: 'Transform JSON data structure for standardization',
      category: 'Data Transformation',
      defaultProperties: {
        'Jolt Transformation DSL': 'Chain',
        'Jolt Specification': JSON.stringify([{
          "operation": "shift",
          "spec": {
            "timestamp": "data.timestamp",
            "asset_id": "data.asset_id",
            "value": "data.value",
            "unit": "data.unit"
          }
        }], null, 2)
      }
    },
    {
      name: 'PI Web API Reader',
      type: 'org.apache.nifi.processors.standard.InvokeHTTP',
      description: 'Read data from OSI PI System via PI Web API',
      category: 'PI System',
      defaultProperties: {
        'HTTP Method': 'GET',
        'Remote URL': '${pi.webapi.url}/streams/${pi.point.webid}/recorded',
        'Basic Authentication Username': '${pi.username}',
        'Basic Authentication Password': '${pi.password}',
        'Connection Timeout': '30 sec',
        'Read Timeout': '60 sec',
        'Accept': 'application/json'
      }
    },
    {
      name: 'PI SQL Query Processor',
      type: 'org.apache.nifi.processors.standard.ExecuteSQL',
      description: 'Execute SQL queries against PI Data Archive via PI SQL DAS',
      category: 'PI System',
      defaultProperties: {
        'Database Connection Pooling Service': 'PI-SQL-Connection-Pool',
        'SQL select query': 'SELECT tag, time, value, status FROM piarchive..picomp2 WHERE tag = ? AND time >= ? AND time <= ?',
        'Max Wait Time': '0 seconds',
        'Normalize Table/Column Names': 'false'
      }
    },
    {
      name: 'PI Point Data Collector',
      type: 'org.apache.nifi.processors.standard.InvokeHTTP',
      description: 'Collect current and historical data from specific PI points',
      category: 'PI System',
      defaultProperties: {
        'HTTP Method': 'GET',
        'Remote URL': '${pi.webapi.url}/points?path=${pi.point.path}&startTime=${startTime}&endTime=${endTime}',
        'Basic Authentication Username': '${pi.username}',
        'Basic Authentication Password': '${pi.password}',
        'Connection Timeout': '30 sec',
        'Read Timeout': '60 sec'
      }
    },
    {
      name: 'PI AF Element Reader',
      type: 'org.apache.nifi.processors.standard.InvokeHTTP',
      description: 'Read Asset Framework element data and attributes',
      category: 'PI System',
      defaultProperties: {
        'HTTP Method': 'GET',
        'Remote URL': '${pi.webapi.url}/elements/${pi.element.webid}/attributes',
        'Basic Authentication Username': '${pi.username}',
        'Basic Authentication Password': '${pi.password}',
        'Connection Timeout': '30 sec',
        'Read Timeout': '60 sec'
      }
    },
    {
      name: 'PI File Import Processor',
      type: 'org.apache.nifi.processors.standard.GetFile',
      description: 'Import CSV/Excel files exported from PI Data Link',
      category: 'PI System',
      defaultProperties: {
        'Input Directory': '${pi.export.directory}',
        'File Filter': '.*\\.(csv|xlsx)$',
        'Keep Source File': 'true',
        'Minimum File Age': '1 sec',
        'Polling Interval': '10 sec'
      }
    },
    {
      name: 'PI Data Formatter',
      type: 'org.apache.nifi.processors.standard.ConvertRecord',
      description: 'Convert PI data formats and handle quality codes',
      category: 'PI System',
      defaultProperties: {
        'Record Reader': 'JsonTreeReader',
        'Record Writer': 'JsonRecordSetWriter',
        'Include Zero Record FlowFiles': 'false'
      }
    }
  ];

  // Mock processor data with oil & gas specific metrics
  const mockProcessors: NiFiProcessor[] = [
    {
      id: 'proc-001',
      name: 'Plant A SCADA Collector',
      type: 'org.apache.nifi.processors.standard.InvokeHTTP',
      state: 'RUNNING',
      relationships: ['success', 'failure', 'retry'],
      properties: {
        'HTTP Method': 'GET',
        'Remote URL': 'http://192.168.1.100:8080/api/data',
        'Connection Timeout': '30 sec'
      },
      bulletinLevel: 'WARN',
      runStatus: 'Running',
      activeThreadCount: 1,
      terminatedThreadCount: 0,
      inputCount: 0,
      outputCount: 1247,
      bytesRead: 0,
      bytesWritten: 2485632,
      flowFilesReceived: 0,
      flowFilesSent: 1247,
      readTime: '00:00:00.000',
      writeTime: '00:02:15.456',
      processingTime: '00:00:12.234'
    },
    {
      id: 'proc-002', 
      name: 'OPC UA Unit 1 Reader',
      type: 'org.apache.nifi.processors.opc.GetOPCData',
      state: 'RUNNING',
      relationships: ['success', 'failure'],
      properties: {
        'OPC Server Endpoint': 'opc.tcp://192.168.1.101:4840',
        'Security Policy': 'None',
        'Sampling Rate': '1000 ms'
      },
      bulletinLevel: 'INFO',
      runStatus: 'Running',
      activeThreadCount: 1,
      terminatedThreadCount: 0,
      inputCount: 0,
      outputCount: 3421,
      bytesRead: 0,
      bytesWritten: 5247843,
      flowFilesReceived: 0,
      flowFilesSent: 3421,
      readTime: '00:00:00.000',
      writeTime: '00:05:42.123',
      processingTime: '00:00:08.567'
    },
    {
      id: 'proc-003',
      name: 'JSON Data Transformer',
      type: 'org.apache.nifi.processors.standard.JoltTransformJSON',
      state: 'RUNNING',
      relationships: ['success', 'failure'],
      properties: {
        'Jolt Transformation DSL': 'Chain',
        'Pretty Print': 'false'
      },
      bulletinLevel: 'INFO',
      runStatus: 'Running',
      activeThreadCount: 2,
      terminatedThreadCount: 0,
      inputCount: 4668,
      outputCount: 4668,
      bytesRead: 7733475,
      bytesWritten: 6852341,
      flowFilesReceived: 4668,
      flowFilesSent: 4668,
      readTime: '00:01:23.456',
      writeTime: '00:01:45.789',
      processingTime: '00:00:22.333'
    },
    {
      id: 'proc-004',
      name: 'Kafka Data Publisher',
      type: 'org.apache.nifi.processors.kafka.pubsub.PublishKafka_2_6',
      state: 'STOPPED',
      relationships: ['success', 'failure'],
      properties: {
        'Kafka Brokers': 'kafka:29092',
        'Topic Name': 'sensor-data',
        'Delivery Guarantee': '1'
      },
      bulletinLevel: 'ERROR',
      runStatus: 'Stopped',
      validationErrors: ['Topic does not exist: sensor-data-backup'],
      activeThreadCount: 0,
      terminatedThreadCount: 0,
      inputCount: 0,
      outputCount: 0,
      bytesRead: 0,
      bytesWritten: 0,
      flowFilesReceived: 0,
      flowFilesSent: 0,
      readTime: '00:00:00.000',
      writeTime: '00:00:00.000',
      processingTime: '00:00:00.000'
    }
  ];

  useEffect(() => {
    setProcessors(mockProcessors);
  }, []);

  const getStatusColor = (state: string) => {
    switch (state) {
      case 'RUNNING': return 'success';
      case 'STOPPED': return 'default';
      case 'INVALID': return 'error';
      case 'DISABLED': return 'warning';
      default: return 'default';
    }
  };

  const getStatusIcon = (state: string) => {
    switch (state) {
      case 'RUNNING': return <SuccessIcon color="success" />;
      case 'STOPPED': return <StopIcon color="disabled" />;
      case 'INVALID': return <ErrorIcon color="error" />;
      case 'DISABLED': return <WarningIcon color="warning" />;
      default: return <StopIcon />;
    }
  };

  const handleProcessorAction = async (processorId: string, action: 'start' | 'stop' | 'delete') => {
    setLoading(true);
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      if (action === 'delete') {
        setProcessors(prev => prev.filter(p => p.id !== processorId));
        setSnackbar({ open: true, message: 'Processor deleted successfully', severity: 'success' });
      } else {
        setProcessors(prev => prev.map(p => 
          p.id === processorId 
            ? { ...p, state: action === 'start' ? 'RUNNING' : 'STOPPED', runStatus: action === 'start' ? 'Running' : 'Stopped' }
            : p
        ));
        setSnackbar({ open: true, message: `Processor ${action}ed successfully`, severity: 'success' });
      }
    } catch (error) {
      setSnackbar({ open: true, message: `Failed to ${action} processor`, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    // Simulate API call to refresh processor data
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Update mock data with new statistics
    setProcessors(prev => prev.map(p => ({
      ...p,
      outputCount: p.outputCount + Math.floor(Math.random() * 10),
      bytesWritten: p.bytesWritten + Math.floor(Math.random() * 10000),
      flowFilesSent: p.flowFilesSent + Math.floor(Math.random() * 5)
    })));
    
    setRefreshing(false);
    setSnackbar({ open: true, message: 'Processor data refreshed', severity: 'info' });
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getThroughputColor = (count: number) => {
    if (count > 3000) return 'success';
    if (count > 1000) return 'warning';
    return 'error';
  };

  const handleUploadTemplate = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // Simulate upload delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock template processing
      const templateName = file.name.replace('.xml', '');
      setSnackbar({ 
        open: true, 
        message: `Template "${templateName}" uploaded successfully`, 
        severity: 'success' 
      });
      setUploadDialogOpen(false);
    } catch (error) {
      setSnackbar({ 
        open: true, 
        message: 'Failed to upload template', 
        severity: 'error' 
      });
    } finally {
      setUploading(false);
    }
  };

  const handleOpenConfig = (processor: NiFiProcessor) => {
    setConfigProcessor(processor);
    setConfigDialogOpen(true);
  };

  const handleSaveConfig = () => {
    if (!configProcessor) return;
    
    setSnackbar({ 
      open: true, 
      message: `Configuration saved for "${configProcessor.name}"`, 
      severity: 'success' 
    });
    setConfigDialogOpen(false);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">NiFi Processor Management</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button 
            variant="outlined" 
            startIcon={refreshing ? <CircularProgress size={20} /> : <RefreshIcon />}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button 
            variant="outlined" 
            startIcon={<UploadIcon />}
            onClick={() => setUploadDialogOpen(true)}
          >
            Upload Template
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateDialogOpen(true)}>
            Create Processor
          </Button>
        </Box>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <SuccessIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Running
                  </Typography>
                  <Typography variant="h4">
                    {processors.filter(p => p.state === 'RUNNING').length}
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
                <StopIcon sx={{ fontSize: 40, color: 'grey.500', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Stopped
                  </Typography>
                  <Typography variant="h4">
                    {processors.filter(p => p.state === 'STOPPED').length}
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
                <TimelineIcon sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Total FlowFiles
                  </Typography>
                  <Typography variant="h4">
                    {processors.reduce((sum, p) => sum + p.flowFilesSent, 0).toLocaleString()}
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
                <StatsIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Data Processed
                  </Typography>
                  <Typography variant="h4">
                    {formatBytes(processors.reduce((sum, p) => sum + p.bytesWritten, 0))}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Processors Table */}
      <Paper sx={{ width: '100%', mb: 2 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Processor</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Throughput</TableCell>
                <TableCell>Data Processed</TableCell>
                <TableCell>Active Threads</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {processors.map((processor) => (
                <TableRow key={processor.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getStatusIcon(processor.state)}
                      <Box>
                        <Typography variant="body2" fontWeight="bold">
                          {processor.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {processor.id}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {processor.type.split('.').pop()}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip 
                        label={processor.state}
                        color={getStatusColor(processor.state) as any}
                        size="small"
                      />
                      {processor.validationErrors && processor.validationErrors.length > 0 && (
                        <Tooltip title={processor.validationErrors.join(', ')}>
                          <ErrorIcon color="error" fontSize="small" />
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" color={getThroughputColor(processor.outputCount)}>
                        {processor.outputCount.toLocaleString()} FlowFiles
                      </Typography>
                      <LinearProgress 
                        variant="determinate" 
                        value={Math.min((processor.outputCount / 5000) * 100, 100)}
                        color={getThroughputColor(processor.outputCount) as any}
                        sx={{ mt: 0.5, height: 4 }}
                      />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {formatBytes(processor.bytesWritten)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {processor.activeThreadCount}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Tooltip title={processor.state === 'RUNNING' ? 'Stop' : 'Start'}>
                        <IconButton 
                          size="small"
                          onClick={() => handleProcessorAction(processor.id, processor.state === 'RUNNING' ? 'stop' : 'start')}
                          disabled={loading}
                        >
                          {processor.state === 'RUNNING' ? <PauseIcon /> : <PlayIcon />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Details">
                        <IconButton 
                          size="small"
                          onClick={() => {
                            setSelectedProcessor(processor);
                            setDetailsDialogOpen(true);
                          }}
                        >
                          <StatsIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Configure">
                        <IconButton 
                          size="small"
                          onClick={() => handleOpenConfig(processor)}
                        >
                          <SettingsIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton 
                          size="small"
                          onClick={() => handleProcessorAction(processor.id, 'delete')}
                          disabled={loading}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Create Processor Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Processor</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Processor Name"
              placeholder="e.g., SCADA Data Collector - Unit 1"
              sx={{ mb: 2 }}
            />
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Processor Template</InputLabel>
              <Select label="Processor Template" defaultValue="">
                {processorTemplates.map((template, index) => (
                  <MenuItem key={index} value={template.type}>
                    <Box>
                      <Typography variant="body2" fontWeight="bold">
                        {template.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {template.description}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Processor Templates */}
            <Typography variant="h6" gutterBottom>
              Available Templates
            </Typography>
            {processorTemplates.map((template, index) => (
              <Accordion key={index}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Chip label={template.category} size="small" />
                    <Typography fontWeight="bold">{template.name}</Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography color="text.secondary" paragraph>
                    {template.description}
                  </Typography>
                  <Typography variant="subtitle2" gutterBottom>
                    Default Properties:
                  </Typography>
                  <Box component="pre" sx={{ fontSize: 12, backgroundColor: 'grey.100', p: 1, borderRadius: 1 }}>
                    {JSON.stringify(template.defaultProperties, null, 2)}
                  </Box>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained"
            onClick={() => {
              setSnackbar({ open: true, message: 'Processor created successfully', severity: 'success' });
              setCreateDialogOpen(false);
            }}
          >
            Create Processor
          </Button>
        </DialogActions>
      </Dialog>

      {/* Processor Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Processor Details: {selectedProcessor?.name}
        </DialogTitle>
        <DialogContent>
          {selectedProcessor && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Statistics</Typography>
                <Paper sx={{ p: 2 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">FlowFiles Sent</Typography>
                      <Typography variant="h6">{selectedProcessor.flowFilesSent.toLocaleString()}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Bytes Written</Typography>
                      <Typography variant="h6">{formatBytes(selectedProcessor.bytesWritten)}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Active Threads</Typography>
                      <Typography variant="h6">{selectedProcessor.activeThreadCount}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Processing Time</Typography>
                      <Typography variant="h6">{selectedProcessor.processingTime}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Configuration</Typography>
                <Paper sx={{ p: 2 }}>
                  <Box component="pre" sx={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(selectedProcessor.properties, null, 2)}
                  </Box>
                </Paper>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Relationships</Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {selectedProcessor.relationships.map((rel, index) => (
                    <Chip key={index} label={rel} variant="outlined" />
                  ))}
                </Box>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Upload Template Dialog */}
      <Dialog open={uploadDialogOpen} onClose={() => setUploadDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Upload NiFi Template</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography paragraph>
              Upload a NiFi template (.xml file) to create processors with pre-configured settings.
            </Typography>
            <Button
              variant="outlined"
              component="label"
              startIcon={<UploadIcon />}
              disabled={uploading}
              sx={{ mb: 2 }}
            >
              {uploading ? 'Uploading...' : 'Choose Template File'}
              <input
                type="file"
                accept=".xml"
                hidden
                onChange={handleUploadTemplate}
              />
            </Button>
            {uploading && (
              <Box sx={{ mt: 2 }}>
                <CircularProgress size={24} />
                <Typography variant="body2" sx={{ ml: 2, display: 'inline' }}>
                  Processing template...
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialogOpen(false)} disabled={uploading}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>

      {/* Processor Configuration Dialog */}
      <Dialog open={configDialogOpen} onClose={() => setConfigDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Configure Processor: {configProcessor?.name}
        </DialogTitle>
        <DialogContent>
          {configProcessor && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom>Processor Properties</Typography>
              <Grid container spacing={2}>
                {Object.entries(configProcessor.properties).map(([key, value]) => (
                  <Grid item xs={12} sm={6} key={key}>
                    <TextField
                      fullWidth
                      label={key}
                      value={value}
                      onChange={(e) => {
                        setConfigProcessor(prev => prev ? {
                          ...prev,
                          properties: { ...prev.properties, [key]: e.target.value }
                        } : null);
                      }}
                    />
                  </Grid>
                ))}
              </Grid>
              
              <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>Scheduling</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Run Schedule"
                    defaultValue="0 sec"
                    helperText="How often to run the processor"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Concurrent Tasks"
                    type="number"
                    defaultValue={1}
                    helperText="Number of concurrent tasks"
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfigDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveConfig}>
            Save Configuration
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default NiFiProcessorManager;