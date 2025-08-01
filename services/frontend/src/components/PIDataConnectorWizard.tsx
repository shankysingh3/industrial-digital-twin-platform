import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Alert,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Divider,
  List,
  ListItem,
  ListItemText,
  Checkbox,
  ListItemIcon,
  Snackbar
} from '@mui/material';
import {
  Storage as PIIcon,
  Add as AddIcon,
  Edit as EditIcon,
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Settings as SettingsIcon,
  Timeline as TimelineIcon,
  Sync as SyncIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon
} from '@mui/icons-material';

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
      id={`pi-connector-tabpanel-${index}`}
      aria-labelledby={`pi-connector-tab-${index}`}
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

interface PIConnection {
  id: string;
  name: string;
  type: 'webapi' | 'jdbc' | 'odbc' | 'file' | 'custom';
  endpoint: string;
  authMethod: 'basic' | 'oauth' | 'certificate' | 'windows';
  credentials: {
    username?: string;
    password?: string;
    domain?: string;
    clientId?: string;
    clientSecret?: string;
    certificatePath?: string;
  };
  status: 'connected' | 'disconnected' | 'error' | 'testing';
  lastTested?: Date;
  description?: string;
}

interface PIDataSource {
  id: string;
  connectionId: string;
  name: string;
  type: 'points' | 'elements' | 'custom_query';
  points: string[];
  elementPaths: string[];
  customQuery?: string;
  timeRange: {
    start: string;
    end: string;
    isRealTime: boolean;
  };
  frequency: {
    mode: 'batch' | 'stream';
    interval: number;
    unit: 'seconds' | 'minutes' | 'hours';
  };
  destination: {
    type: 'kafka' | 'database' | 'file';
    target: string;
    format: 'json' | 'csv' | 'parquet';
  };
  transformation?: {
    enabled: boolean;
    unitConversion?: Record<string, string>;
    qualityFiltering?: boolean;
    aggregation?: 'none' | 'average' | 'sum' | 'min' | 'max';
  };
  status: 'active' | 'inactive' | 'error';
}

interface ConnectionFormData {
  name: string;
  type: PIConnection['type'];
  endpoint: string;
  authMethod: PIConnection['authMethod'];
  credentials: {
    username: string;
    password: string;
    domain: string;
    clientId: string;
    clientSecret: string;
    certificatePath: string;
  };
  description: string;
}

interface DataSourceFormData {
  name: string;
  connectionId: string;
  type: PIDataSource['type'];
  points: string[];
  elementPaths: string[];
  customQuery: string;
  timeRange: {
    start: string;
    end: string;
    isRealTime: boolean;
  };
  frequency: {
    mode: 'batch' | 'stream';
    interval: number;
    unit: 'seconds' | 'minutes' | 'hours';
  };
  destination: {
    type: 'kafka' | 'database' | 'file';
    target: string;
    format: 'json' | 'csv' | 'parquet';
  };
  transformation: {
    enabled: boolean;
    unitConversion: Record<string, string>;
    qualityFiltering: boolean;
    aggregation: 'none' | 'average' | 'sum' | 'min' | 'max';
  };
}

const PIDataConnectorWizard: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [connections, setConnections] = useState<PIConnection[]>([]);
  const [dataSources, setDataSources] = useState<PIDataSource[]>([]);
  const [testingConnection, setTestingConnection] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [selectedConnectionType, setSelectedConnectionType] = useState<'webapi' | 'jdbc' | 'file' | 'custom'>('webapi');
  
  // Dialog states
  const [connectionDialogOpen, setConnectionDialogOpen] = useState(false);
  const [dataSourceDialogOpen, setDataSourceDialogOpen] = useState(false);
  const [editingConnection, setEditingConnection] = useState<PIConnection | null>(null);
  const [editingDataSource, setEditingDataSource] = useState<PIDataSource | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'info' });
  const [showPassword, setShowPassword] = useState(false);
  
  // Form data
  const [connectionForm, setConnectionForm] = useState<ConnectionFormData>({
    name: '',
    type: 'webapi',
    endpoint: '',
    authMethod: 'basic',
    credentials: {
      username: '',
      password: '',
      domain: '',
      clientId: '',
      clientSecret: '',
      certificatePath: ''
    },
    description: ''
  });
  
  const [dataSourceForm, setDataSourceForm] = useState<DataSourceFormData>({
    name: '',
    connectionId: '',
    type: 'points',
    points: [],
    elementPaths: [],
    customQuery: '',
    timeRange: {
      start: '*-1h',
      end: '*',
      isRealTime: true
    },
    frequency: {
      mode: 'stream',
      interval: 5,
      unit: 'seconds'
    },
    destination: {
      type: 'kafka',
      target: 'pi-data',
      format: 'json'
    },
    transformation: {
      enabled: false,
      unitConversion: {},
      qualityFiltering: true,
      aggregation: 'none'
    }
  });

  // Mock data for demonstration
  useEffect(() => {
    const mockConnections: PIConnection[] = [
      {
        id: 'conn_001',
        name: 'ADNOC PI Server - Primary',
        type: 'webapi',
        endpoint: 'https://pi-server.adnoc.ae/piwebapi',
        authMethod: 'basic',
        credentials: { username: 'pi_user', password: '••••••••' },
        status: 'connected',
        lastTested: new Date(Date.now() - 30000),
        description: 'Primary PI Web API connection for ADNOC operations'
      },
      {
        id: 'conn_002',
        name: 'PI SQL Data Access',
        type: 'jdbc',
        endpoint: 'jdbc:pisqlodbc://pi-server:5450/piarchive',
        authMethod: 'windows',
        credentials: { username: 'domain\\service_account' },
        status: 'connected',
        lastTested: new Date(Date.now() - 120000),
        description: 'JDBC connection via PI SQL DAS for historical data queries'
      },
      {
        id: 'conn_003',
        name: 'File-based PI Export',
        type: 'file',
        endpoint: '/network/share/pi-exports',
        authMethod: 'windows',
        credentials: { username: 'export_user' },
        status: 'disconnected',
        description: 'File-based connection for PI Data Link exports'
      }
    ];

    const mockDataSources: PIDataSource[] = [
      {
        id: 'ds_001',
        connectionId: 'conn_001',
        name: 'Habshan Gas Processing - Real-time',
        type: 'points',
        points: ['HABSHAN.GAS.UNIT1.TEMP', 'HABSHAN.GAS.UNIT1.PRES', 'HABSHAN.GAS.UNIT1.FLOW'],
        elementPaths: [],
        timeRange: { start: '*-1h', end: '*', isRealTime: true },
        frequency: { mode: 'stream', interval: 5, unit: 'seconds' },
        destination: { type: 'kafka', target: 'habshan-realtime-data', format: 'json' },
        transformation: { 
          enabled: true, 
          unitConversion: { 'temperature': 'celsius', 'pressure': 'bar' },
          qualityFiltering: true,
          aggregation: 'none'
        },
        status: 'active'
      },
      {
        id: 'ds_002',
        connectionId: 'conn_002',
        name: 'Historical Production Data',
        type: 'elements',
        points: [],
        elementPaths: ['/ADNOC/Sites/Habshan/Units/*/Production/*'],
        timeRange: { start: '*-24h', end: '*', isRealTime: false },
        frequency: { mode: 'batch', interval: 1, unit: 'hours' },
        destination: { type: 'database', target: 'timeseries_data', format: 'json' },
        transformation: { enabled: false },
        status: 'active'
      }
    ];

    setConnections(mockConnections);
    setDataSources(mockDataSources);
  }, []);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleOpenConnectionDialog = (connection?: PIConnection) => {
    if (connection) {
      setEditingConnection(connection);
      setConnectionForm({
        name: connection.name,
        type: connection.type,
        endpoint: connection.endpoint,
        authMethod: connection.authMethod,
        credentials: { 
          username: connection.credentials.username || '',
          password: '', 
          domain: connection.credentials.domain || '',
          clientId: connection.credentials.clientId || '',
          clientSecret: '', 
          certificatePath: connection.credentials.certificatePath || ''
        },
        description: connection.description || ''
      });
    } else {
      setEditingConnection(null);
      setConnectionForm({
        name: '',
        type: 'webapi',
        endpoint: '',
        authMethod: 'basic',
        credentials: {
          username: '',
          password: '',
          domain: '',
          clientId: '',
          clientSecret: '',
          certificatePath: ''
        },
        description: ''
      });
    }
    setConnectionDialogOpen(true);
  };

  const handleSaveConnection = () => {
    const newConnection: PIConnection = {
      id: editingConnection?.id || `conn_${Date.now()}`,
      name: connectionForm.name,
      type: connectionForm.type,
      endpoint: connectionForm.endpoint,
      authMethod: connectionForm.authMethod,
      credentials: connectionForm.credentials,
      status: 'disconnected',
      description: connectionForm.description
    };

    if (editingConnection) {
      setConnections(prev => prev.map(conn => 
        conn.id === editingConnection.id ? newConnection : conn
      ));
    } else {
      setConnections(prev => [...prev, newConnection]);
    }

    setConnectionDialogOpen(false);
    setEditingConnection(null);
  };

  const handleOpenDataSourceDialog = (dataSource?: PIDataSource) => {
    if (dataSource) {
      setEditingDataSource(dataSource);
      setDataSourceForm({
        name: dataSource.name,
        connectionId: dataSource.connectionId,
        type: dataSource.type,
        points: dataSource.points,
        elementPaths: dataSource.elementPaths,
        customQuery: dataSource.customQuery || '',
        timeRange: dataSource.timeRange,
        frequency: dataSource.frequency,
        destination: dataSource.destination,
        transformation: {
          enabled: dataSource.transformation?.enabled || false,
          unitConversion: dataSource.transformation?.unitConversion || {},
          qualityFiltering: dataSource.transformation?.qualityFiltering || true,
          aggregation: dataSource.transformation?.aggregation || 'none'
        }
      });
    } else {
      setEditingDataSource(null);
      setDataSourceForm({
        name: '',
        connectionId: connections[0]?.id || '',
        type: 'points',
        points: [],
        elementPaths: [],
        customQuery: '',
        timeRange: {
          start: '*-1h',
          end: '*',
          isRealTime: true
        },
        frequency: {
          mode: 'stream',
          interval: 5,
          unit: 'seconds'
        },
        destination: {
          type: 'kafka',
          target: 'pi-data',
          format: 'json'
        },
        transformation: {
          enabled: false,
          unitConversion: {},
          qualityFiltering: true,
          aggregation: 'none'
        }
      });
    }
    setDataSourceDialogOpen(true);
  };

  const handleSaveDataSource = () => {
    const newDataSource: PIDataSource = {
      id: editingDataSource?.id || `ds_${Date.now()}`,
      ...dataSourceForm,
      status: 'inactive'
    };

    if (editingDataSource) {
      setDataSources(prev => prev.map(ds => 
        ds.id === editingDataSource.id ? newDataSource : ds
      ));
    } else {
      setDataSources(prev => [...prev, newDataSource]);
    }

    setDataSourceDialogOpen(false);
    setEditingDataSource(null);
  };

  const handleTestConnection = async (connectionId: string) => {
    setTestingConnection(connectionId);
    try {
      // Simulate connection test delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock test result (randomly success or failure for demo)
      const isSuccess = Math.random() > 0.3;
      
      if (isSuccess) {
        setConnections(prev => prev.map(conn => 
          conn.id === connectionId ? { ...conn, status: 'connected' } : conn
        ));
        setSnackbar({ 
          open: true, 
          message: 'Connection test successful!', 
          severity: 'success' 
        });
      } else {
        setConnections(prev => prev.map(conn => 
          conn.id === connectionId ? { ...conn, status: 'error' } : conn
        ));
        setSnackbar({ 
          open: true, 
          message: 'Connection test failed. Please check your credentials and endpoint.', 
          severity: 'error' 
        });
      }
    } catch (error) {
      setSnackbar({ 
        open: true, 
        message: 'Connection test failed unexpectedly.', 
        severity: 'error' 
      });
    } finally {
      setTestingConnection(null);
    }
  };

  const getConnectionStatusIcon = (status: PIConnection['status']) => {
    switch (status) {
      case 'connected': return <SuccessIcon color="success" />;
      case 'disconnected': return <ErrorIcon color="error" />;
      case 'error': return <WarningIcon color="warning" />;
      case 'testing': return <SyncIcon color="primary" />;
      default: return <ErrorIcon />;
    }
  };

  const getConnectionTypeLabel = (type: PIConnection['type']) => {
    switch (type) {
      case 'webapi': return 'PI Web API';
      case 'jdbc': return 'JDBC/SQL';
      case 'odbc': return 'ODBC';
      case 'file': return 'File-based';
      case 'custom': return 'Custom API';
      default: return type;
    }
  };

  const renderConnectionsTab = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">PI System Connections</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenConnectionDialog()}
        >
          Add Connection
        </Button>
      </Box>

      <Grid container spacing={3}>
        {connections.map((connection) => (
          <Grid item xs={12} md={6} lg={4} key={connection.id}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  {getConnectionStatusIcon(connection.status)}
                  <Typography variant="h6" sx={{ ml: 1, flexGrow: 1 }}>
                    {connection.name}
                  </Typography>
                  <Chip 
                    label={getConnectionTypeLabel(connection.type)}
                    size="small"
                    variant="outlined"
                  />
                </Box>
                
                <Typography color="text.secondary" gutterBottom>
                  {connection.description}
                </Typography>
                
                <Box sx={{ mt: 2, mb: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    Endpoint: {connection.endpoint}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Auth: {connection.authMethod}
                  </Typography>
                  {connection.lastTested && (
                    <Typography variant="body2" color="text.secondary">
                      Last tested: {connection.lastTested.toLocaleString()}
                    </Typography>
                  )}
                </Box>

                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={testingConnection === connection.id ? <SyncIcon /> : <SettingsIcon />}
                    onClick={() => handleTestConnection(connection.id)}
                    disabled={testingConnection === connection.id}
                  >
                    {testingConnection === connection.id ? 'Testing...' : 'Test'}
                  </Button>
                  <Button
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => handleOpenConnectionDialog(connection)}
                  >
                    Edit
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {connections.length === 0 && (
          <Grid item xs={12}>
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <PIIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No PI Connections Configured
              </Typography>
              <Typography color="text.secondary" paragraph>
                Start by adding a connection to your OSI PI System using PI Web API, JDBC, or file-based access.
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => handleOpenConnectionDialog()}
              >
                Add Your First Connection
              </Button>
            </Paper>
          </Grid>
        )}
      </Grid>
    </Box>
  );

  const renderDataSourcesTab = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">PI Data Sources</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDataSourceDialog()}
          disabled={connections.length === 0}
        >
          Add Data Source
        </Button>
      </Box>

      {connections.length === 0 && (
        <Alert severity="info" sx={{ mb: 3 }}>
          You need to configure at least one PI connection before creating data sources.
        </Alert>
      )}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Connection</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Frequency</TableCell>
              <TableCell>Destination</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {dataSources.map((dataSource) => {
              const connection = connections.find(c => c.id === dataSource.connectionId);
              return (
                <TableRow key={dataSource.id}>
                  <TableCell>
                    <Typography variant="subtitle2">{dataSource.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {dataSource.type === 'points' ? `${dataSource.points.length} points` :
                       dataSource.type === 'elements' ? `${dataSource.elementPaths.length} element paths` :
                       'Custom query'}
                    </Typography>
                  </TableCell>
                  <TableCell>{connection?.name || 'Unknown'}</TableCell>
                  <TableCell>
                    <Chip label={dataSource.type} size="small" />
                  </TableCell>
                  <TableCell>
                    {dataSource.frequency.mode === 'stream' ? 
                      `Every ${dataSource.frequency.interval} ${dataSource.frequency.unit}` :
                      `Batch: ${dataSource.frequency.interval} ${dataSource.frequency.unit}`
                    }
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2">{dataSource.destination.type}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {dataSource.destination.target}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={dataSource.status}
                      color={dataSource.status === 'active' ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title="Edit">
                        <IconButton 
                          size="small"
                          onClick={() => handleOpenDataSourceDialog(dataSource)}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={dataSource.status === 'active' ? 'Stop' : 'Start'}>
                        <IconButton size="small">
                          {dataSource.status === 'active' ? <StopIcon /> : <PlayIcon />}
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {dataSources.length === 0 && connections.length > 0 && (
        <Paper sx={{ p: 4, textAlign: 'center', mt: 3 }}>
          <TimelineIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No Data Sources Configured
          </Typography>
          <Typography color="text.secondary" paragraph>
            Create data sources to start streaming or batch-loading data from your PI System.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDataSourceDialog()}
          >
            Create Data Source
          </Button>
        </Paper>
      )}
    </Box>
  );

  const renderWizardTab = () => (
    <Box>
      <Typography variant="h6" gutterBottom>
        PI Data Connector Setup Wizard
      </Typography>
      <Typography color="text.secondary" paragraph>
        Follow these steps to set up a complete data pipeline from your OSI PI System.
      </Typography>

      <Stepper activeStep={wizardStep} orientation="vertical">
        <Step>
          <StepLabel>Choose Connection Method</StepLabel>
          <StepContent>
            <Typography paragraph>
              Select how you want to connect to your PI System. Each method has different requirements and capabilities.
            </Typography>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Card 
                  sx={{ 
                    cursor: 'pointer', 
                    '&:hover': { bgcolor: 'action.hover' },
                    border: selectedConnectionType === 'webapi' ? 2 : 0,
                    borderColor: 'primary.main'
                  }}
                  onClick={() => setSelectedConnectionType('webapi')}
                >
                  <CardContent>
                    <Typography variant="h6" gutterBottom>PI Web API</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Modern REST API access. Best for real-time data and cloud integration.
                    </Typography>
                    <Chip label="Recommended" color="primary" size="small" sx={{ mt: 1 }} />
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card 
                  sx={{ 
                    cursor: 'pointer', 
                    '&:hover': { bgcolor: 'action.hover' },
                    border: selectedConnectionType === 'jdbc' ? 2 : 0,
                    borderColor: 'primary.main'
                  }}
                  onClick={() => setSelectedConnectionType('jdbc')}
                >
                  <CardContent>
                    <Typography variant="h6" gutterBottom>JDBC/SQL</Typography>
                    <Typography variant="body2" color="text.secondary">
                      SQL-based access via PI SQL DAS. Great for historical data queries.
                    </Typography>
                    <Chip label="Enterprise" color="secondary" size="small" sx={{ mt: 1 }} />
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card 
                  sx={{ 
                    cursor: 'pointer', 
                    '&:hover': { bgcolor: 'action.hover' },
                    border: selectedConnectionType === 'file' ? 2 : 0,
                    borderColor: 'primary.main'
                  }}
                  onClick={() => setSelectedConnectionType('file')}
                >
                  <CardContent>
                    <Typography variant="h6" gutterBottom>File Export</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Import CSV/Excel files from PI Data Link or scheduled exports.
                    </Typography>
                    <Chip label="Simple" color="info" size="small" sx={{ mt: 1 }} />
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card 
                  sx={{ 
                    cursor: 'pointer', 
                    '&:hover': { bgcolor: 'action.hover' },
                    border: selectedConnectionType === 'custom' ? 2 : 0,
                    borderColor: 'primary.main'
                  }}
                  onClick={() => setSelectedConnectionType('custom')}
                >
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Custom API</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Connect to custom .NET service using PI AF SDK or other methods.
                    </Typography>
                    <Chip label="Advanced" color="warning" size="small" sx={{ mt: 1 }} />
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
            <Box sx={{ mb: 2, mt: 2 }}>
              <Button
                variant="contained"
                onClick={() => setWizardStep(1)}
                sx={{ mt: 1, mr: 1 }}
              >
                Continue
              </Button>
            </Box>
          </StepContent>
        </Step>

        <Step>
          <StepLabel>Configure Connection</StepLabel>
          <StepContent>
            <Typography paragraph>
              Configure your {selectedConnectionType === 'webapi' ? 'PI Web API' : 
                             selectedConnectionType === 'jdbc' ? 'JDBC/SQL' :
                             selectedConnectionType === 'file' ? 'File Export' : 'Custom API'} connection.
            </Typography>
            
            {/* Connection configuration based on selected type */}
            {selectedConnectionType === 'webapi' && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Connection Name"
                    placeholder="e.g., Production PI Server"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="PI Web API Endpoint"
                    placeholder="https://pi-server.company.com/piwebapi"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Username"
                    placeholder="domain\\username"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Password"
                    type="password"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={<Switch />}
                    label="Use Windows Authentication"
                  />
                </Grid>
              </Grid>
            )}
            
            {selectedConnectionType === 'jdbc' && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Connection Name"
                    placeholder="e.g., PI SQL DAS Connection"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="JDBC URL"
                    placeholder="jdbc:pi://pi-server:5450/PIArchive"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Username"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Password"
                    type="password"
                    sx={{ mb: 2 }}
                  />
                </Grid>
              </Grid>
            )}
            
            {selectedConnectionType === 'file' && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Connection Name"
                    placeholder="e.g., PI Data Export Files"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="File Path/Directory"
                    placeholder="\\\\file-server\\pi-exports"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel>File Format</InputLabel>
                    <Select defaultValue="csv" label="File Format">
                      <MenuItem value="csv">CSV</MenuItem>
                      <MenuItem value="excel">Excel</MenuItem>
                      <MenuItem value="json">JSON</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Polling Interval (seconds)"
                    type="number"
                    defaultValue={60}
                    sx={{ mb: 2 }}
                  />
                </Grid>
              </Grid>
            )}
            
            {selectedConnectionType === 'custom' && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Connection Name"
                    placeholder="e.g., Custom PI Service"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Custom API Endpoint"
                    placeholder="http://custom-service:8080/api"
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="API Key/Token"
                    type="password"
                    sx={{ mb: 2 }}
                  />
                </Grid>
              </Grid>
            )}
            
            <Box sx={{ mb: 2, mt: 2 }}>
              <Button
                variant="outlined"
                startIcon={<PlayIcon />}
                sx={{ mt: 1, mr: 1 }}
              >
                Test Connection
              </Button>
              <Button
                variant="contained"
                onClick={() => setWizardStep(2)}
                sx={{ mt: 1, mr: 1 }}
              >
                Continue
              </Button>
              <Button
                onClick={() => setWizardStep(0)}
                sx={{ mt: 1, mr: 1 }}
              >
                Back
              </Button>
            </Box>
          </StepContent>
        </Step>

        <Step>
          <StepLabel>Select Data Sources</StepLabel>
          <StepContent>
            <Typography paragraph>
              Choose which PI points, elements, or custom queries you want to include.
            </Typography>
            <Box sx={{ mb: 2 }}>
              <Button
                variant="contained"
                onClick={() => setWizardStep(3)}
                sx={{ mt: 1, mr: 1 }}
              >
                Continue
              </Button>
              <Button
                onClick={() => setWizardStep(1)}
                sx={{ mt: 1, mr: 1 }}
              >
                Back
              </Button>
            </Box>
          </StepContent>
        </Step>

        <Step>
          <StepLabel>Configure Destination</StepLabel>
          <StepContent>
            <Typography paragraph>
              Specify where the data should be sent (Kafka, database, files).
            </Typography>
            <Box sx={{ mb: 2 }}>
              <Button
                variant="contained"
                onClick={() => alert('Wizard completed! This would create the NiFi processors.')}
                sx={{ mt: 1, mr: 1 }}
              >
                Deploy Pipeline
              </Button>
              <Button
                onClick={() => setWizardStep(2)}
                sx={{ mt: 1, mr: 1 }}
              >
                Back
              </Button>
            </Box>
          </StepContent>
        </Step>
      </Stepper>
    </Box>
  );

  const renderConnectionDialog = () => (
    <Dialog 
      open={connectionDialogOpen} 
      onClose={() => setConnectionDialogOpen(false)}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        {editingConnection ? 'Edit PI Connection' : 'Add PI Connection'}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Connection Name"
                value={connectionForm.name}
                onChange={(e) => setConnectionForm({...connectionForm, name: e.target.value})}
                placeholder="e.g., ADNOC PI Server - Primary"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Connection Type</InputLabel>
                <Select
                  value={connectionForm.type}
                  label="Connection Type"
                  onChange={(e) => setConnectionForm({...connectionForm, type: e.target.value as PIConnection['type']})}
                >
                  <MenuItem value="webapi">PI Web API</MenuItem>
                  <MenuItem value="jdbc">JDBC/SQL</MenuItem>
                  <MenuItem value="odbc">ODBC</MenuItem>
                  <MenuItem value="file">File-based</MenuItem>
                  <MenuItem value="custom">Custom API</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Endpoint URL"
                value={connectionForm.endpoint}
                onChange={(e) => setConnectionForm({...connectionForm, endpoint: e.target.value})}
                placeholder={
                  connectionForm.type === 'webapi' ? 'https://pi-server.company.com/piwebapi' :
                  connectionForm.type === 'jdbc' ? 'jdbc:pisqlodbc://pi-server:5450/piarchive' :
                  connectionForm.type === 'file' ? '/network/share/pi-exports' :
                  'Enter connection endpoint'
                }
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Authentication Method</InputLabel>
                <Select
                  value={connectionForm.authMethod}
                  label="Authentication Method"
                  onChange={(e) => setConnectionForm({...connectionForm, authMethod: e.target.value as PIConnection['authMethod']})}
                >
                  <MenuItem value="basic">Basic Authentication</MenuItem>
                  <MenuItem value="oauth">OAuth 2.0</MenuItem>
                  <MenuItem value="certificate">Certificate</MenuItem>
                  <MenuItem value="windows">Windows Authentication</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Username"
                value={connectionForm.credentials.username}
                onChange={(e) => setConnectionForm({
                  ...connectionForm,
                  credentials: {...connectionForm.credentials, username: e.target.value}
                })}
                disabled={connectionForm.authMethod === 'certificate'}
              />
            </Grid>
            {connectionForm.authMethod === 'basic' && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={connectionForm.credentials.password}
                  onChange={(e) => setConnectionForm({
                    ...connectionForm,
                    credentials: {...connectionForm.credentials, password: e.target.value}
                  })}
                  InputProps={{
                    endAdornment: (
                      <IconButton
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    )
                  }}
                />
              </Grid>
            )}
            {connectionForm.authMethod === 'windows' && (
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Domain"
                  value={connectionForm.credentials.domain}
                  onChange={(e) => setConnectionForm({
                    ...connectionForm,
                    credentials: {...connectionForm.credentials, domain: e.target.value}
                  })}
                  placeholder="e.g., COMPANY"
                />
              </Grid>
            )}
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={2}
                value={connectionForm.description}
                onChange={(e) => setConnectionForm({...connectionForm, description: e.target.value})}
                placeholder="Optional description for this connection"
              />
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setConnectionDialogOpen(false)}>
          Cancel
        </Button>
        <Button 
          variant="contained" 
          onClick={handleSaveConnection}
          disabled={!connectionForm.name || !connectionForm.endpoint}
        >
          Save Connection
        </Button>
      </DialogActions>
    </Dialog>
  );

  const renderDataSourceDialog = () => (
    <Dialog 
      open={dataSourceDialogOpen} 
      onClose={() => setDataSourceDialogOpen(false)}
      maxWidth="lg"
      fullWidth
    >
      <DialogTitle>
        {editingDataSource ? 'Edit Data Source' : 'Add Data Source'}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Data Source Name"
                value={dataSourceForm.name}
                onChange={(e) => setDataSourceForm({...dataSourceForm, name: e.target.value})}
                placeholder="e.g., Habshan Gas Processing - Real-time"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>PI Connection</InputLabel>
                <Select
                  value={dataSourceForm.connectionId}
                  label="PI Connection"
                  onChange={(e) => setDataSourceForm({...dataSourceForm, connectionId: e.target.value})}
                >
                  {connections.map((conn) => (
                    <MenuItem key={conn.id} value={conn.id}>
                      {conn.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Data Source Type</InputLabel>
                <Select
                  value={dataSourceForm.type}
                  label="Data Source Type"
                  onChange={(e) => setDataSourceForm({...dataSourceForm, type: e.target.value as PIDataSource['type']})}
                >
                  <MenuItem value="points">PI Points</MenuItem>
                  <MenuItem value="elements">AF Elements</MenuItem>
                  <MenuItem value="custom_query">Custom Query</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={dataSourceForm.timeRange.isRealTime}
                    onChange={(e) => setDataSourceForm({
                      ...dataSourceForm,
                      timeRange: {...dataSourceForm.timeRange, isRealTime: e.target.checked}
                    })}
                  />
                }
                label="Real-time Data"
              />
            </Grid>
            
            {dataSourceForm.type === 'points' && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="PI Point Tags"
                  multiline
                  rows={3}
                  value={dataSourceForm.points.join('\n')}
                  onChange={(e) => setDataSourceForm({
                    ...dataSourceForm,
                    points: e.target.value.split('\n').filter(p => p.trim())
                  })}
                  placeholder="Enter PI point tags, one per line&#10;e.g.&#10;HABSHAN.GAS.UNIT1.TEMP&#10;HABSHAN.GAS.UNIT1.PRES&#10;HABSHAN.GAS.UNIT1.FLOW"
                />
              </Grid>
            )}

            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Frequency Mode</InputLabel>
                <Select
                  value={dataSourceForm.frequency.mode}
                  label="Frequency Mode"
                  onChange={(e) => setDataSourceForm({
                    ...dataSourceForm,
                    frequency: {...dataSourceForm.frequency, mode: e.target.value as 'batch' | 'stream'}
                  })}
                >
                  <MenuItem value="stream">Stream</MenuItem>
                  <MenuItem value="batch">Batch</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Interval"
                type="number"
                value={dataSourceForm.frequency.interval}
                onChange={(e) => setDataSourceForm({
                  ...dataSourceForm,
                  frequency: {...dataSourceForm.frequency, interval: parseInt(e.target.value)}
                })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Unit</InputLabel>
                <Select
                  value={dataSourceForm.frequency.unit}
                  label="Unit"
                  onChange={(e) => setDataSourceForm({
                    ...dataSourceForm,
                    frequency: {...dataSourceForm.frequency, unit: e.target.value as 'seconds' | 'minutes' | 'hours'}
                  })}
                >
                  <MenuItem value="seconds">Seconds</MenuItem>
                  <MenuItem value="minutes">Minutes</MenuItem>
                  <MenuItem value="hours">Hours</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Destination Type</InputLabel>
                <Select
                  value={dataSourceForm.destination.type}
                  label="Destination Type"
                  onChange={(e) => setDataSourceForm({
                    ...dataSourceForm,
                    destination: {...dataSourceForm.destination, type: e.target.value as 'kafka' | 'database' | 'file'}
                  })}
                >
                  <MenuItem value="kafka">Kafka Topic</MenuItem>
                  <MenuItem value="database">Database</MenuItem>
                  <MenuItem value="file">File</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Destination Target"
                value={dataSourceForm.destination.target}
                onChange={(e) => setDataSourceForm({
                  ...dataSourceForm,
                  destination: {...dataSourceForm.destination, target: e.target.value}
                })}
                placeholder={
                  dataSourceForm.destination.type === 'kafka' ? 'Topic name' :
                  dataSourceForm.destination.type === 'database' ? 'Table name' :
                  'File path'
                }
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Data Format</InputLabel>
                <Select
                  value={dataSourceForm.destination.format}
                  label="Data Format"
                  onChange={(e) => setDataSourceForm({
                    ...dataSourceForm,
                    destination: {...dataSourceForm.destination, format: e.target.value as 'json' | 'csv' | 'parquet'}
                  })}
                >
                  <MenuItem value="json">JSON</MenuItem>
                  <MenuItem value="csv">CSV</MenuItem>
                  <MenuItem value="parquet">Parquet</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setDataSourceDialogOpen(false)}>
          Cancel
        </Button>
        <Button 
          variant="contained" 
          onClick={handleSaveDataSource}
          disabled={!dataSourceForm.name || !dataSourceForm.connectionId}
        >
          Save Data Source
        </Button>
      </DialogActions>
    </Dialog>
  );

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        PI System Data Connector
      </Typography>
      <Typography color="text.secondary" paragraph>
        Configure connections to OSI PI / AVEVA PI System for real-time and historical data integration.
      </Typography>

      <Paper sx={{ width: '100%', typography: 'body1' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={handleTabChange}>
            <Tab label="Connections" icon={<PIIcon />} />
            <Tab label="Data Sources" icon={<TimelineIcon />} />
            <Tab label="Setup Wizard" icon={<SettingsIcon />} />
          </Tabs>
        </Box>

        <TabPanel value={activeTab} index={0}>
          {renderConnectionsTab()}
        </TabPanel>

        <TabPanel value={activeTab} index={1}>
          {renderDataSourcesTab()}
        </TabPanel>

        <TabPanel value={activeTab} index={2}>
          {renderWizardTab()}
        </TabPanel>
      </Paper>

      {/* Dialogs */}
      {renderConnectionDialog()}
      {renderDataSourceDialog()}

      {/* Snackbar for notifications */}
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

export default PIDataConnectorWizard;