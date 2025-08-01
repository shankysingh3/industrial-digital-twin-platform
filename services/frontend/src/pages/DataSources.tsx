import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  CircularProgress,
  Tooltip
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Storage as StorageIcon,
  Cloud as CloudIcon,
  Router as RouterIcon,
  Settings as SettingsIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Refresh as RefreshIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Storage as DatabaseIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Timeline as TimelineIcon,
  AccountTree as PipelineIcon
} from '@mui/icons-material';
import NiFiProcessorManager from '../components/NiFiProcessorManager';
import KafkaTopicManager from '../components/KafkaTopicManager';
import DataPipelineVisualization from '../components/DataPipelineVisualization';
import PIDataConnectorWizard from '../components/PIDataConnectorWizard';

interface DataSource {
  source_id: string;
  name: string;
  source_type: string;
  connection_config: any;
  enabled: boolean;
  status: string;
}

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
      id={`datasource-tabpanel-${index}`}
      aria-labelledby={`datasource-tab-${index}`}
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

const DataSources: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const [editDialog, setEditDialog] = useState(false);
  const [selectedSource, setSelectedSource] = useState<DataSource | null>(null);
  const [testingConnection, setTestingConnection] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'info' });

  // Mock data
  const dataSources: DataSource[] = [
    {
      source_id: 'DS-001',
      name: 'Plant A Historian',
      source_type: 'historian_database', 
      connection_config: { host: '192.168.1.100', port: 1433, database: 'PlantHistorian' },
      enabled: true,
      status: 'connected'
    },
    {
      source_id: 'DS-002',
      name: 'OPC UA Server - Unit 1',
      source_type: 'opc_ua',
      connection_config: { endpoint_url: 'opc.tcp://192.168.1.101:4840' },
      enabled: true,
      status: 'connected'
    },
    {
      source_id: 'DS-003',
      name: 'Modbus RTU Gateway',
      source_type: 'modbus',
      connection_config: { host: '192.168.1.102', port: 502 },
      enabled: false,
      status: 'error'
    }
  ];

  const connectionStats = {
    total_sources: 12,
    active_sources: 9,
    error_sources: 2,
    total_data_points_today: 2847562,
    uptime_percentage: 98.7
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleEditSource = (source: DataSource) => {
    setSelectedSource(source);
    setEditDialog(true);
  };

  const handleToggleSource = async (source: DataSource) => {
    const action = source.enabled ? 'disabled' : 'enabled';
    setSnackbar({ 
      open: true, 
      message: `Data source "${source.name}" has been ${action}`, 
      severity: 'info' 
    });
  };

  const handleTestConnection = async (source: DataSource) => {
    setTestingConnection(source.source_id);
    try {
      // Simulate connection test
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock different test results based on current status
      if (source.status === 'error') {
        setSnackbar({ 
          open: true, 
          message: `Connection test failed for "${source.name}": Unable to reach endpoint`, 
          severity: 'error' 
        });
      } else {
        setSnackbar({ 
          open: true, 
          message: `Connection test successful for "${source.name}"`, 
          severity: 'success' 
        });
      }
    } catch (error) {
      setSnackbar({ 
        open: true, 
        message: `Connection test failed for "${source.name}"`, 
        severity: 'error' 
      });
    } finally {
      setTestingConnection(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'success';
      case 'connecting': return 'info';
      case 'error': return 'error';
      case 'disabled': return 'default';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected': return <CheckCircleIcon color="success" />;
      case 'connecting': return <CircularProgress size={20} />;
      case 'error': return <ErrorIcon color="error" />;
      case 'disabled': return <PauseIcon color="disabled" />;
      default: return <ErrorIcon />;
    }
  };

  const getSourceTypeIcon = (sourceType: string) => {
    switch (sourceType) {
      case 'historian_database': return <DatabaseIcon />;
      case 'opc_ua': return <RouterIcon />;
      case 'modbus': return <SettingsIcon />;
      case 'rest_api': return <CloudIcon />;
      case 'mqtt': return <StorageIcon />;
      default: return <StorageIcon />;
    }
  };

  const getSourceTypeLabel = (sourceType: string) => {
    const labels = {
      historian_database: 'Historian Database',
      opc_ua: 'OPC UA',
      modbus: 'Modbus',
      rest_api: 'REST API',
      mqtt: 'MQTT',
      file: 'File System'
    };
    return labels[sourceType as keyof typeof labels] || sourceType;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Data Sources</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenDialog(true)}>
            Add Data Source
          </Button>
        </Box>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <StorageIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Total Sources
                  </Typography>
                  <Typography variant="h4">
                    {connectionStats.total_sources}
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
                <CheckCircleIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Active
                  </Typography>
                  <Typography variant="h4">
                    {connectionStats.active_sources}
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
                <StorageIcon sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Data Points Today
                  </Typography>
                  <Typography variant="h4">
                    {connectionStats.total_data_points_today.toLocaleString()}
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
                <DatabaseIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Uptime
                  </Typography>
                  <Typography variant="h4">
                    {connectionStats.uptime_percentage.toFixed(1)}%
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ width: '100%', typography: 'body1' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="All Sources" icon={<StorageIcon />} />
            <Tab label="Pipeline Flow" icon={<PipelineIcon />} />
            <Tab label="NiFi Processors" icon={<SettingsIcon />} />
            <Tab label="Kafka Topics" icon={<TimelineIcon />} />
            <Tab label="PI System Connector" icon={<DatabaseIcon />} />
            <Tab label="Industrial Protocols" icon={<RouterIcon />} />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Configuration</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dataSources.map((source) => (
                  <TableRow key={source.source_id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getSourceTypeIcon(source.source_type)}
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            {source.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {source.source_id}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={getSourceTypeLabel(source.source_type)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getStatusIcon(source.status)}
                        <Chip 
                          label={source.status.toUpperCase()}
                          color={getStatusColor(source.status) as any}
                          size="small"
                        />
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {source.source_type === 'historian_database' && 
                          `${source.connection_config.host}:${source.connection_config.port}`}
                        {source.source_type === 'opc_ua' && source.connection_config.endpoint_url}
                        {source.source_type === 'modbus' && 
                          `${source.connection_config.host}:${source.connection_config.port}`}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleEditSource(source)}>
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={source.enabled ? "Disable" : "Enable"}>
                          <IconButton size="small" onClick={() => handleToggleSource(source)}>
                            {source.enabled ? <PauseIcon /> : <PlayIcon />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Test Connection">
                          <IconButton 
                            size="small" 
                            onClick={() => handleTestConnection(source)}
                            disabled={testingConnection === source.source_id}
                          >
                            {testingConnection === source.source_id ? (
                              <CircularProgress size={16} />
                            ) : (
                              <SettingsIcon />
                            )}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Box sx={{ mt: -3 }}>
            <DataPipelineVisualization />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Box sx={{ mt: -3 }}>
            <NiFiProcessorManager />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Box sx={{ mt: -3 }}>
            <KafkaTopicManager />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          <Box sx={{ mt: -3 }}>
            <PIDataConnectorWizard />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={5}>
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6">Industrial Protocol Connections</Typography>
              <Button 
                variant="contained" 
                startIcon={<AddIcon />}
                onClick={() => {
                  setSnackbar({ 
                    open: true, 
                    message: 'Protocol connection wizard opened', 
                    severity: 'info' 
                  });
                }}
              >
                Add Protocol Connection
              </Button>
            </Box>
            
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <RouterIcon sx={{ fontSize: 32, color: 'primary.main', mr: 2 }} />
                      <Typography variant="h6">OPC UA</Typography>
                    </Box>
                    <Typography color="text.secondary" paragraph>
                      Connect to OPC UA servers for real-time industrial data access with security and reliability.
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button variant="outlined" size="small" fullWidth>
                        Configure
                      </Button>
                      <Button variant="text" size="small">
                        Test
                      </Button>
                    </Box>
                    <Box sx={{ mt: 2 }}>
                      <Chip label="2 Connections" size="small" color="success" />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <SettingsIcon sx={{ fontSize: 32, color: 'warning.main', mr: 2 }} />
                      <Typography variant="h6">Modbus</Typography>
                    </Box>
                    <Typography color="text.secondary" paragraph>
                      Connect to Modbus TCP/RTU devices for reading sensor data and controlling equipment.
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button variant="outlined" size="small" fullWidth>
                        Configure
                      </Button>
                      <Button variant="text" size="small">
                        Test
                      </Button>
                    </Box>
                    <Box sx={{ mt: 2 }}>
                      <Chip label="1 Connection" size="small" color="error" />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <CloudIcon sx={{ fontSize: 32, color: 'info.main', mr: 2 }} />
                      <Typography variant="h6">MQTT</Typography>
                    </Box>
                    <Typography color="text.secondary" paragraph>
                      Connect to MQTT brokers for lightweight messaging and IoT device communication.
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button variant="outlined" size="small" fullWidth>
                        Configure
                      </Button>
                      <Button variant="text" size="small">
                        Test
                      </Button>
                    </Box>
                    <Box sx={{ mt: 2 }}>
                      <Chip label="3 Connections" size="small" color="success" />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
            
            <Typography variant="h6" sx={{ mt: 4, mb: 2 }}>
              Active Protocol Connections
            </Typography>
            
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Protocol</TableCell>
                    <TableCell>Connection Name</TableCell>
                    <TableCell>Endpoint</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Last Data</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <RouterIcon />
                        <Typography variant="body2">OPC UA</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>Production Line 1</TableCell>
                    <TableCell>opc.tcp://192.168.1.101:4840</TableCell>
                    <TableCell>
                      <Chip label="CONNECTED" color="success" size="small" />
                    </TableCell>
                    <TableCell>2 min ago</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Configure">
                          <IconButton size="small">
                            <SettingsIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Test Connection">
                          <IconButton size="small">
                            <PlayIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                  
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <SettingsIcon />
                        <Typography variant="body2">Modbus</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>Temperature Sensors</TableCell>
                    <TableCell>192.168.1.102:502</TableCell>
                    <TableCell>
                      <Chip label="ERROR" color="error" size="small" />
                    </TableCell>
                    <TableCell>1 hour ago</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Configure">
                          <IconButton size="small">
                            <SettingsIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Test Connection">
                          <IconButton size="small">
                            <PlayIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                  
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CloudIcon />
                        <Typography variant="body2">MQTT</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>IoT Device Gateway</TableCell>
                    <TableCell>mqtt://broker.plant.local:1883</TableCell>
                    <TableCell>
                      <Chip label="CONNECTED" color="success" size="small" />
                    </TableCell>
                    <TableCell>30 sec ago</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Configure">
                          <IconButton size="small">
                            <SettingsIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Test Connection">
                          <IconButton size="small">
                            <PlayIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </TabPanel>
      </Paper>

      {/* Edit Data Source Dialog */}
      <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Edit Data Source</DialogTitle>
        <DialogContent>
          {selectedSource && (
            <Box sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="Data Source Name"
                defaultValue={selectedSource.name}
                sx={{ mb: 2 }}
              />
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Source Type</InputLabel>
                <Select label="Source Type" defaultValue={selectedSource.source_type}>
                  <MenuItem value="historian_database">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DatabaseIcon />
                      Historian Database
                    </Box>
                  </MenuItem>
                  <MenuItem value="opc_ua">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <RouterIcon />
                      OPC UA Server
                    </Box>
                  </MenuItem>
                  <MenuItem value="modbus">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <SettingsIcon />
                      Modbus TCP/RTU
                    </Box>
                  </MenuItem>
                </Select>
              </FormControl>
              
              <Typography variant="h6" sx={{ mb: 2 }}>Connection Configuration</Typography>
              
              {selectedSource.source_type === 'historian_database' && (
                <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                  <TextField
                    label="Host"
                    defaultValue={selectedSource.connection_config.host}
                    sx={{ flex: 2 }}
                  />
                  <TextField
                    label="Port"
                    type="number"
                    defaultValue={selectedSource.connection_config.port}
                    sx={{ flex: 1 }}
                  />
                  <TextField
                    label="Database"
                    defaultValue={selectedSource.connection_config.database}
                    sx={{ flex: 2 }}
                  />
                </Box>
              )}
              
              {selectedSource.source_type === 'opc_ua' && (
                <TextField
                  fullWidth
                  label="Endpoint URL"
                  defaultValue={selectedSource.connection_config.endpoint_url}
                  sx={{ mb: 2 }}
                />
              )}
              
              {selectedSource.source_type === 'modbus' && (
                <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                  <TextField
                    label="Host"
                    defaultValue={selectedSource.connection_config.host}
                    sx={{ flex: 2 }}
                  />
                  <TextField
                    label="Port"
                    type="number"
                    defaultValue={selectedSource.connection_config.port}
                    sx={{ flex: 1 }}
                  />
                </Box>
              )}
              
              <Alert severity="info" sx={{ mt: 2 }}>
                Connection configuration will be validated when saved.
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog(false)} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          <Button 
            variant="contained" 
            startIcon={<SaveIcon />}
            onClick={() => {
              setSnackbar({ open: true, message: 'Data source updated successfully', severity: 'success' });
              setEditDialog(false);
            }}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Data Source</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Data Source Name"
              placeholder="e.g., Plant A Historian"
              sx={{ mb: 2 }}
            />
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Source Type</InputLabel>
              <Select label="Source Type" defaultValue="">
                <MenuItem value="historian_database">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <DatabaseIcon />
                    Historian Database
                  </Box>
                </MenuItem>
                <MenuItem value="opc_ua">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <RouterIcon />
                    OPC UA Server
                  </Box>
                </MenuItem>
                <MenuItem value="modbus">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <SettingsIcon />
                    Modbus TCP/RTU
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>
            <Alert severity="info" sx={{ mt: 2 }}>
              Full configuration wizard with connection testing will be implemented with NiFi integration.
            </Alert>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          <Button 
            variant="contained" 
            startIcon={<SaveIcon />}
            onClick={() => {
              setSnackbar({ open: true, message: 'Data source configuration saved', severity: 'success' });
              setOpenDialog(false);
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert severity={snackbar.severity as 'success' | 'error' | 'info'} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DataSources;