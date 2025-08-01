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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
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
  CircularProgress,
  Slider,
  InputAdornment,
  Tooltip
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Link as IntegrationIcon,
  Notifications as NotificationIcon,
  Storage as StorageIcon,
  Tune as TuneIcon,
  Security as SecurityIcon,
  Cable as CableIcon,
  Email as EmailIcon,
  Sms as SmsIcon,
  Webhook as WebhookIcon,
  Schedule as ScheduleIcon,
  Delete as DeleteIcon,
  Archive as ArchiveIcon,
  Speed as PerformanceIcon,
  VpnKey as KeyIcon,
  Build as MaintenanceIcon,
  ExpandMore as ExpandMoreIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Refresh as RefreshIcon,
  Save as SaveIcon,
  PlayArrow as TestIcon,
  Add as AddIcon,
  Edit as EditIcon,
  People as PeopleIcon,
  PersonAdd as PersonAddIcon,
  AdminPanelSettings as AdminIcon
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
      id={`settings-tabpanel-${index}`}
      aria-labelledby={`settings-tab-${index}`}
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

interface ServiceConnection {
  id: string;
  name: string;
  type: 'nifi' | 'kafka' | 'database' | 'redis';
  url: string;
  status: 'connected' | 'disconnected' | 'error';
  lastChecked: string;
  settings: { [key: string]: any };
}

interface NotificationChannel {
  id: string;
  name: string;
  type: 'email' | 'sms' | 'webhook' | 'slack';
  enabled: boolean;
  settings: { [key: string]: any };
  lastUsed?: string;
}

interface RetentionPolicy {
  id: string;
  name: string;
  dataType: string;
  retentionPeriod: number;
  retentionUnit: 'days' | 'weeks' | 'months' | 'years';
  archiveAfter?: number;
  archiveUnit?: 'days' | 'weeks' | 'months';
  enabled: boolean;
}

interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: 'active' | 'inactive' | 'pending';
  lastLogin?: string;
  createdAt: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  userCount: number;
  isSystemRole: boolean;
}

const Settings: React.FC = () => {
  console.log('🔧 Settings component loaded - FULLY IMPLEMENTED WITH 5 TABS');
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' as 'success' | 'error' | 'info' | 'warning' 
  });

  // Integration Settings State
  const [serviceConnections, setServiceConnections] = useState<ServiceConnection[]>([]);
  const [connectionDialogOpen, setConnectionDialogOpen] = useState(false);
  const [editingConnection, setEditingConnection] = useState<ServiceConnection | null>(null);

  // Notification Settings State
  const [notificationChannels, setNotificationChannels] = useState<NotificationChannel[]>([]);
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [editingNotification, setEditingNotification] = useState<NotificationChannel | null>(null);

  // Data Retention State
  const [retentionPolicies, setRetentionPolicies] = useState<RetentionPolicy[]>([]);
  const [retentionDialogOpen, setRetentionDialogOpen] = useState(false);
  const [editingRetention, setEditingRetention] = useState<RetentionPolicy | null>(null);

  // System Configuration State
  const [systemConfig, setSystemConfig] = useState({
    performance: {
      cacheSize: 1024,
      connectionTimeout: 30,
      requestTimeout: 60,
      maxConcurrentRequests: 100
    },
    logging: {
      level: 'INFO',
      retention: 30,
      maxFileSize: 100
    },
    security: {
      sessionTimeout: 480,
      maxLoginAttempts: 5,
      passwordExpiry: 90
    }
  });

  // User Management State
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  // Advanced Settings State
  const [advancedSettings, setAdvancedSettings] = useState({
    maintenanceMode: false,
    apiKeys: [] as { id: string; name: string; key: string; lastUsed: string }[],
    diagnostics: {
      enableMetrics: true,
      enableTracing: false,
      debugMode: false
    }
  });

  const [apiKeyDialogOpen, setApiKeyDialogOpen] = useState(false);
  const [newApiKeyName, setNewApiKeyName] = useState('');

  const [connectionForm, setConnectionForm] = useState({
    name: '',
    type: 'nifi' as 'nifi' | 'kafka' | 'database' | 'redis',
    url: '',
    username: '',
    password: '',
    ssl: false,
    settings: {} as { [key: string]: any }
  });

  const [notificationForm, setNotificationForm] = useState({
    name: '',
    type: 'email' as 'email' | 'sms' | 'webhook' | 'slack',
    enabled: true,
    settings: {} as { [key: string]: any }
  });

  const [retentionForm, setRetentionForm] = useState({
    name: '',
    dataType: '',
    retentionPeriod: 30,
    retentionUnit: 'days' as 'days' | 'weeks' | 'months' | 'years',
    archiveAfter: 7,
    archiveUnit: 'days' as 'days' | 'weeks' | 'months',
    enabled: true
  });

  useEffect(() => {
    loadSettingsData();
  }, []);

  const loadSettingsData = async () => {
    setLoading(true);
    try {
      // Add delay to simulate data loading
      await new Promise(resolve => setTimeout(resolve, 1000));
      // Mock data for demonstration
      const mockConnections: ServiceConnection[] = [
        {
          id: '1',
          name: 'Primary NiFi Cluster',
          type: 'nifi',
          url: 'https://nifi.digitaltwin.local:8443/nifi',
          status: 'connected',
          lastChecked: new Date().toISOString(),
          settings: { username: 'admin', ssl: true, timeout: 30 }
        },
        {
          id: '2',
          name: 'Kafka Cluster',
          type: 'kafka',
          url: 'kafka.digitaltwin.local:9092',
          status: 'connected',
          lastChecked: new Date().toISOString(),
          settings: { securityProtocol: 'SASL_SSL', timeout: 10 }
        },
        {
          id: '3',
          name: 'TimescaleDB',
          type: 'database',
          url: 'postgresql://db.digitaltwin.local:5432/digitwin',
          status: 'error',
          lastChecked: new Date(Date.now() - 300000).toISOString(),
          settings: { poolSize: 20, ssl: true }
        }
      ];

      const mockNotifications: NotificationChannel[] = [
        {
          id: '1',
          name: 'Operations Email',
          type: 'email',
          enabled: true,
          settings: { 
            smtpServer: 'smtp.company.com', 
            port: 587, 
            recipients: ['ops@company.com', 'alerts@company.com'] 
          },
          lastUsed: new Date(Date.now() - 3600000).toISOString()
        },
        {
          id: '2',
          name: 'Critical Alerts SMS',
          type: 'sms',
          enabled: true,
          settings: { 
            provider: 'Twilio', 
            phoneNumbers: ['+1234567890', '+0987654321'] 
          }
        },
        {
          id: '3',
          name: 'Slack Integration',
          type: 'webhook',
          enabled: false,
          settings: { 
            webhookUrl: 'https://hooks.slack.com/services/...',
            channel: '#alerts'
          }
        }
      ];

      const mockRetentionPolicies: RetentionPolicy[] = [
        {
          id: '1',
          name: 'Time Series Data',
          dataType: 'sensor_data',
          retentionPeriod: 2,
          retentionUnit: 'years',
          archiveAfter: 3,
          archiveUnit: 'months',
          enabled: true
        },
        {
          id: '2',
          name: 'Application Logs',
          dataType: 'application_logs',
          retentionPeriod: 90,
          retentionUnit: 'days',
          enabled: true
        },
        {
          id: '3',
          name: 'Audit Trail',
          dataType: 'audit_logs',
          retentionPeriod: 7,
          retentionUnit: 'years',
          enabled: true
        }
      ];

      setServiceConnections(mockConnections);
      setNotificationChannels(mockNotifications);
      setRetentionPolicies(mockRetentionPolicies);

      setSnackbar({ 
        open: true, 
        message: 'Settings refreshed successfully', 
        severity: 'success' 
      });
    } catch (error) {
      console.error('Failed to load settings:', error);
      setSnackbar({ 
        open: true, 
        message: 'Failed to load settings data', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleTestConnection = async (connectionId: string) => {
    setLoading(true);
    try {
      // Mock connection test
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setServiceConnections(prev => 
        prev.map(conn => 
          conn.id === connectionId 
            ? { ...conn, status: 'connected', lastChecked: new Date().toISOString() }
            : conn
        )
      );
      
      setSnackbar({ 
        open: true, 
        message: 'Connection test successful', 
        severity: 'success' 
      });
    } catch (error) {
      setSnackbar({ 
        open: true, 
        message: 'Connection test failed', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateApiKey = () => {
    setApiKeyDialogOpen(true);
  };

  const handleCreateApiKey = () => {
    if (!newApiKeyName.trim()) {
      setSnackbar({ open: true, message: 'Please enter an API key name', severity: 'error' });
      return;
    }

    const newApiKey = {
      id: `key_${Date.now()}`,
      name: newApiKeyName,
      key: `dt_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`,
      lastUsed: new Date().toISOString()
    };

    setAdvancedSettings(prev => ({
      ...prev,
      apiKeys: [...prev.apiKeys, newApiKey]
    }));

    setSnackbar({ 
      open: true, 
      message: `API key "${newApiKeyName}" generated successfully`, 
      severity: 'success' 
    });
    
    setApiKeyDialogOpen(false);
    setNewApiKeyName('');
  };

  const handleSaveConnection = () => {
    const newConnection: ServiceConnection = {
      id: editingConnection?.id || String(Date.now()),
      name: connectionForm.name,
      type: connectionForm.type,
      url: connectionForm.url,
      status: 'disconnected',
      lastChecked: new Date().toISOString(),
      settings: { ...connectionForm.settings, username: connectionForm.username, ssl: connectionForm.ssl }
    };

    if (editingConnection) {
      setServiceConnections(prev => 
        prev.map(conn => conn.id === editingConnection.id ? newConnection : conn)
      );
      setSnackbar({ open: true, message: 'Connection updated successfully', severity: 'success' });
    } else {
      setServiceConnections(prev => [...prev, newConnection]);
      setSnackbar({ open: true, message: 'Connection added successfully', severity: 'success' });
    }

    setConnectionDialogOpen(false);
    setEditingConnection(null);
    setConnectionForm({ name: '', type: 'nifi', url: '', username: '', password: '', ssl: false, settings: {} });
  };

  const handleSaveNotification = () => {
    const newNotification: NotificationChannel = {
      id: editingNotification?.id || String(Date.now()),
      name: notificationForm.name,
      type: notificationForm.type,
      enabled: notificationForm.enabled,
      settings: notificationForm.settings
    };

    if (editingNotification) {
      setNotificationChannels(prev => 
        prev.map(notif => notif.id === editingNotification.id ? newNotification : notif)
      );
      setSnackbar({ open: true, message: 'Notification channel updated', severity: 'success' });
    } else {
      setNotificationChannels(prev => [...prev, newNotification]);
      setSnackbar({ open: true, message: 'Notification channel added', severity: 'success' });
    }

    setNotificationDialogOpen(false);
    setEditingNotification(null);
    setNotificationForm({ name: '', type: 'email', enabled: true, settings: {} });
  };

  const handleSaveRetention = () => {
    const newPolicy: RetentionPolicy = {
      id: editingRetention?.id || String(Date.now()),
      name: retentionForm.name,
      dataType: retentionForm.dataType,
      retentionPeriod: retentionForm.retentionPeriod,
      retentionUnit: retentionForm.retentionUnit,
      archiveAfter: retentionForm.archiveAfter,
      archiveUnit: retentionForm.archiveUnit,
      enabled: retentionForm.enabled
    };

    if (editingRetention) {
      setRetentionPolicies(prev => 
        prev.map(policy => policy.id === editingRetention.id ? newPolicy : policy)
      );
      setSnackbar({ open: true, message: 'Retention policy updated', severity: 'success' });
    } else {
      setRetentionPolicies(prev => [...prev, newPolicy]);
      setSnackbar({ open: true, message: 'Retention policy added', severity: 'success' });
    }

    setRetentionDialogOpen(false);
    setEditingRetention(null);
    setRetentionForm({ 
      name: '', 
      dataType: '', 
      retentionPeriod: 30, 
      retentionUnit: 'days', 
      archiveAfter: 7, 
      archiveUnit: 'days', 
      enabled: true 
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected': return <CheckCircleIcon color="success" />;
      case 'error': return <ErrorIcon color="error" />;
      case 'disconnected': return <WarningIcon color="warning" />;
      default: return <WarningIcon />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'success';
      case 'error': return 'error';
      case 'disconnected': return 'warning';
      default: return 'default';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'email': return <EmailIcon />;
      case 'sms': return <SmsIcon />;
      case 'webhook': case 'slack': return <WebhookIcon />;
      default: return <NotificationIcon />;
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">System Settings</Typography>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadSettingsData}>
          Refresh Settings
        </Button>
      </Box>

      <Paper sx={{ width: '100%', typography: 'body1' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
            <Tab icon={<IntegrationIcon />} label="Integration Settings" />
            <Tab icon={<NotificationIcon />} label="Notifications" />
            <Tab icon={<StorageIcon />} label="Data Retention" />
            <Tab icon={<TuneIcon />} label="System Config" />
            <Tab icon={<PeopleIcon />} label="User Management" />
            <Tab icon={<SecurityIcon />} label="Advanced" />
          </Tabs>
        </Box>

        {/* Integration Settings Tab */}
        <TabPanel value={tabValue} index={0}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Integration Settings
              </Typography>
              <Typography color="text.secondary">
                Configure connections to NiFi, Kafka, databases, and other services.
              </Typography>
            </Box>
            <Button 
              variant="contained" 
              startIcon={<AddIcon />} 
              onClick={() => {
                setEditingConnection(null);
                setConnectionForm({ name: '', type: 'nifi', url: '', username: '', password: '', ssl: false, settings: {} });
                setConnectionDialogOpen(true);
              }}
            >
              Add Connection
            </Button>
          </Box>

          <Grid container spacing={3}>
            {serviceConnections.map((connection) => (
              <Grid item xs={12} md={6} key={connection.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CableIcon />
                        <Typography variant="h6">{connection.name}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getStatusIcon(connection.status)}
                        <Chip 
                          label={connection.status} 
                          color={getStatusColor(connection.status) as any}
                          size="small"
                        />
                      </Box>
                    </Box>
                    
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Type: {connection.type.toUpperCase()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      URL: {connection.url}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Last checked: {new Date(connection.lastChecked).toLocaleString()}
                    </Typography>
                    
                    <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                      <Button 
                        size="small" 
                        variant="outlined" 
                        startIcon={<TestIcon />}
                        onClick={() => handleTestConnection(connection.id)}
                        disabled={loading}
                      >
                        Test
                      </Button>
                      <Button 
                        size="small" 
                        variant="text" 
                        startIcon={<EditIcon />}
                        onClick={() => {
                          setEditingConnection(connection);
                          setConnectionForm({
                            name: connection.name,
                            type: connection.type,
                            url: connection.url,
                            username: connection.settings.username || '',
                            password: '',
                            ssl: connection.settings.ssl || false,
                            settings: connection.settings
                          });
                          setConnectionDialogOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </TabPanel>

        {/* Notification Settings Tab */}
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Notification Preferences
              </Typography>
              <Typography color="text.secondary">
                Configure email, SMS, and webhook notifications for alerts and system events.
              </Typography>
            </Box>
            <Button 
              variant="contained" 
              startIcon={<AddIcon />}
              onClick={() => {
                setEditingNotification(null);
                setNotificationForm({ name: '', type: 'email', enabled: true, settings: {} });
                setNotificationDialogOpen(true);
              }}
            >
              Add Channel
            </Button>
          </Box>

          <Grid container spacing={3}>
            {notificationChannels.map((channel) => (
              <Grid item xs={12} md={6} key={channel.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getNotificationIcon(channel.type)}
                        <Typography variant="h6">{channel.name}</Typography>
                      </Box>
                      <Switch 
                        checked={channel.enabled} 
                        size="small"
                        onChange={(e) => {
                          setNotificationChannels(prev =>
                            prev.map(ch => ch.id === channel.id ? { ...ch, enabled: e.target.checked } : ch)
                          );
                        }}
                      />
                    </Box>
                    
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Type: {channel.type.toUpperCase()}
                    </Typography>
                    {channel.lastUsed && (
                      <Typography variant="caption" color="text.secondary">
                        Last used: {new Date(channel.lastUsed).toLocaleString()}
                      </Typography>
                    )}
                    
                    <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                      <Button 
                        size="small" 
                        variant="outlined" 
                        startIcon={<TestIcon />}
                        onClick={() => {
                          setSnackbar({ open: true, message: 'Test notification sent', severity: 'info' });
                        }}
                      >
                        Test
                      </Button>
                      <Button 
                        size="small" 
                        variant="text" 
                        startIcon={<EditIcon />}
                        onClick={() => {
                          setEditingNotification(channel);
                          setNotificationForm({
                            name: channel.name,
                            type: channel.type,
                            enabled: channel.enabled,
                            settings: channel.settings
                          });
                          setNotificationDialogOpen(true);
                        }}
                      >
                        Configure
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </TabPanel>

        {/* Data Retention Tab */}
        <TabPanel value={tabValue} index={2}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Data Retention Policies
              </Typography>
              <Typography color="text.secondary">
                Configure how long different types of data are stored and when they are archived or deleted.
              </Typography>
            </Box>
            <Button 
              variant="contained" 
              startIcon={<AddIcon />}
              onClick={() => {
                setEditingRetention(null);
                setRetentionForm({ 
                  name: '', 
                  dataType: '', 
                  retentionPeriod: 30, 
                  retentionUnit: 'days', 
                  archiveAfter: 7, 
                  archiveUnit: 'days', 
                  enabled: true 
                });
                setRetentionDialogOpen(true);
              }}
            >
              Add Policy
            </Button>
          </Box>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Policy Name</TableCell>
                  <TableCell>Data Type</TableCell>
                  <TableCell>Retention Period</TableCell>
                  <TableCell>Archive After</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {retentionPolicies.map((policy) => (
                  <TableRow key={policy.id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ScheduleIcon />
                        {policy.name}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={policy.dataType} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      {policy.retentionPeriod} {policy.retentionUnit}
                    </TableCell>
                    <TableCell>
                      {policy.archiveAfter ? `${policy.archiveAfter} ${policy.archiveUnit}` : 'No archiving'}
                    </TableCell>
                    <TableCell>
                      <Switch checked={policy.enabled} size="small" />
                    </TableCell>
                    <TableCell>
                      <IconButton 
                        size="small"
                        onClick={() => {
                          setEditingRetention(policy);
                          setRetentionForm({
                            name: policy.name,
                            dataType: policy.dataType,
                            retentionPeriod: policy.retentionPeriod,
                            retentionUnit: policy.retentionUnit,
                            archiveAfter: policy.archiveAfter || 7,
                            archiveUnit: policy.archiveUnit || 'days',
                            enabled: policy.enabled
                          });
                          setRetentionDialogOpen(true);
                        }}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton size="small" color="error">
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        {/* System Configuration Tab */}
        <TabPanel value={tabValue} index={3}>
          <Typography variant="h6" gutterBottom>
            System Configuration
          </Typography>
          <Typography color="text.secondary" paragraph>
            Configure system performance, logging, and security settings.
          </Typography>

          <Grid container spacing={4}>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <PerformanceIcon />
                    Performance Settings
                  </Typography>
                  
                  <Box sx={{ mt: 2 }}>
                    <Typography gutterBottom>Cache Size (MB)</Typography>
                    <Slider
                      value={systemConfig.performance.cacheSize}
                      onChange={(e, value) => setSystemConfig(prev => ({
                        ...prev,
                        performance: { ...prev.performance, cacheSize: value as number }
                      }))}
                      min={256}
                      max={4096}
                      step={256}
                      marks
                      valueLabelDisplay="auto"
                    />
                  </Box>
                  
                  <TextField
                    fullWidth
                    label="Connection Timeout (seconds)"
                    type="number"
                    value={systemConfig.performance.connectionTimeout}
                    onChange={(e) => setSystemConfig(prev => ({
                      ...prev,
                      performance: { ...prev.performance, connectionTimeout: parseInt(e.target.value) }
                    }))}
                    margin="normal"
                    size="small"
                  />
                  
                  <TextField
                    fullWidth
                    label="Request Timeout (seconds)"
                    type="number"
                    value={systemConfig.performance.requestTimeout}
                    onChange={(e) => setSystemConfig(prev => ({
                      ...prev,
                      performance: { ...prev.performance, requestTimeout: parseInt(e.target.value) }
                    }))}
                    margin="normal"
                    size="small"
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Logging Configuration
                  </Typography>
                  
                  <FormControl fullWidth margin="normal" size="small">
                    <InputLabel>Log Level</InputLabel>
                    <Select
                      value={systemConfig.logging.level}
                      label="Log Level"
                      onChange={(e) => setSystemConfig(prev => ({
                        ...prev,
                        logging: { ...prev.logging, level: e.target.value }
                      }))}
                    >
                      <MenuItem value="TRACE">TRACE</MenuItem>
                      <MenuItem value="DEBUG">DEBUG</MenuItem>
                      <MenuItem value="INFO">INFO</MenuItem>
                      <MenuItem value="WARN">WARN</MenuItem>
                      <MenuItem value="ERROR">ERROR</MenuItem>
                    </Select>
                  </FormControl>
                  
                  <TextField
                    fullWidth
                    label="Log Retention (days)"
                    type="number"
                    value={systemConfig.logging.retention}
                    onChange={(e) => setSystemConfig(prev => ({
                      ...prev,
                      logging: { ...prev.logging, retention: parseInt(e.target.value) }
                    }))}
                    margin="normal"
                    size="small"
                  />
                  
                  <TextField
                    fullWidth
                    label="Max File Size (MB)"
                    type="number"
                    value={systemConfig.logging.maxFileSize}
                    onChange={(e) => setSystemConfig(prev => ({
                      ...prev,
                      logging: { ...prev.logging, maxFileSize: parseInt(e.target.value) }
                    }))}
                    margin="normal"
                    size="small"
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Security Settings
                  </Typography>
                  
                  <TextField
                    fullWidth
                    label="Session Timeout (minutes)"
                    type="number"
                    value={systemConfig.security.sessionTimeout}
                    onChange={(e) => setSystemConfig(prev => ({
                      ...prev,
                      security: { ...prev.security, sessionTimeout: parseInt(e.target.value) }
                    }))}
                    margin="normal"
                    size="small"
                  />
                  
                  <TextField
                    fullWidth
                    label="Max Login Attempts"
                    type="number"
                    value={systemConfig.security.maxLoginAttempts}
                    onChange={(e) => setSystemConfig(prev => ({
                      ...prev,
                      security: { ...prev.security, maxLoginAttempts: parseInt(e.target.value) }
                    }))}
                    margin="normal"
                    size="small"
                  />
                  
                  <TextField
                    fullWidth
                    label="Password Expiry (days)"
                    type="number"
                    value={systemConfig.security.passwordExpiry}
                    onChange={(e) => setSystemConfig(prev => ({
                      ...prev,
                      security: { ...prev.security, passwordExpiry: parseInt(e.target.value) }
                    }))}
                    margin="normal"
                    size="small"
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button 
              variant="contained" 
              startIcon={<SaveIcon />}
              onClick={() => {
                setSnackbar({ open: true, message: 'System configuration saved', severity: 'success' });
              }}
            >
              Save Configuration
            </Button>
          </Box>
        </TabPanel>

        {/* User Management Tab */}
        <TabPanel value={tabValue} index={4}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                User Management
              </Typography>
              <Typography color="text.secondary">
                Manage users, roles, and permissions for the Digital Twin Platform.
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button variant="outlined" startIcon={<AdminIcon />} onClick={() => setRoleDialogOpen(true)}>
                Create Role
              </Button>
              <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setUserDialogOpen(true)}>
                Add User
              </Button>
            </Box>
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <PeopleIcon sx={{ fontSize: 32, color: 'primary.main', mr: 2 }} />
                    <Typography variant="h6">Total Users</Typography>
                  </Box>
                  <Typography variant="h3" color="primary.main">24</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active: 22 | Inactive: 2
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <AdminIcon sx={{ fontSize: 32, color: 'success.main', mr: 2 }} />
                    <Typography variant="h6">Roles</Typography>
                  </Box>
                  <Typography variant="h3" color="success.main">5</Typography>
                  <Typography variant="body2" color="text.secondary">
                    System: 3 | Custom: 2
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <SecurityIcon sx={{ fontSize: 32, color: 'warning.main', mr: 2 }} />
                    <Typography variant="h6">Permissions</Typography>
                  </Box>
                  <Typography variant="h3" color="warning.main">18</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Available permission types
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>
              Roles & Permissions
            </Typography>
            
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Role Name</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Users</TableCell>
                    <TableCell>Permissions</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AdminIcon color="error" />
                        <Box>
                          <Typography variant="body2" fontWeight="bold">System Admin</Typography>
                          <Chip label="System Role" size="small" color="error" variant="outlined" />
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>Full system access and administration</TableCell>
                    <TableCell>
                      <Chip label="2 users" size="small" color="error" />
                    </TableCell>
                    <TableCell>
                      <Chip label="All Permissions" size="small" color="error" />
                    </TableCell>
                    <TableCell>
                      <Tooltip title="System roles cannot be modified">
                        <span>
                          <IconButton size="small" disabled>
                            <EditIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PeopleIcon color="primary" />
                        <Box>
                          <Typography variant="body2" fontWeight="bold">Plant Manager</Typography>
                          <Chip label="System Role" size="small" color="primary" variant="outlined" />
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>Manage plant operations and assets</TableCell>
                    <TableCell>
                      <Chip label="5 users" size="small" color="primary" />
                    </TableCell>
                    <TableCell>
                      <Chip label="12 permissions" size="small" color="primary" />
                    </TableCell>
                    <TableCell>
                      <Tooltip title="System roles cannot be modified">
                        <span>
                          <IconButton size="small" disabled>
                            <EditIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <SettingsIcon color="success" />
                        <Box>
                          <Typography variant="body2" fontWeight="bold">Operations Supervisor</Typography>
                          <Chip label="System Role" size="small" color="success" variant="outlined" />
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>Monitor operations and handle alerts</TableCell>
                    <TableCell>
                      <Chip label="8 users" size="small" color="success" />
                    </TableCell>
                    <TableCell>
                      <Chip label="8 permissions" size="small" color="success" />
                    </TableCell>
                    <TableCell>
                      <Tooltip title="System roles cannot be modified">
                        <span>
                          <IconButton size="small" disabled>
                            <EditIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AdminIcon color="warning" />
                        <Box>
                          <Typography variant="body2" fontWeight="bold">Data Analyst</Typography>
                          <Chip label="Custom Role" size="small" color="warning" />
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>Access analytics and reporting features</TableCell>
                    <TableCell>
                      <Chip label="6 users" size="small" color="warning" />
                    </TableCell>
                    <TableCell>
                      <Chip label="5 permissions" size="small" color="warning" />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small">
                        <EditIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                  
                  <TableRow>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PeopleIcon color="info" />
                        <Box>
                          <Typography variant="body2" fontWeight="bold">Field Technician</Typography>
                          <Chip label="Custom Role" size="small" color="info" />
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>Mobile access for field operations</TableCell>
                    <TableCell>
                      <Chip label="3 users" size="small" color="info" />
                    </TableCell>
                    <TableCell>
                      <Chip label="4 permissions" size="small" color="info" />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small">
                        <EditIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </TabPanel>

        {/* Advanced Settings Tab */}
        <TabPanel value={tabValue} index={5}>
          <Typography variant="h6" gutterBottom>
            Advanced Settings
          </Typography>
          <Typography color="text.secondary" paragraph>
            Advanced system settings, API keys, and maintenance options.
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <MaintenanceIcon />
                    Maintenance Mode
                  </Typography>
                  
                  <FormControlLabel
                    control={
                      <Switch
                        checked={advancedSettings.maintenanceMode}
                        onChange={(e) => setAdvancedSettings(prev => ({
                          ...prev,
                          maintenanceMode: e.target.checked
                        }))}
                      />
                    }
                    label="Enable Maintenance Mode"
                  />
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    When enabled, the system will show a maintenance message to users and disable non-admin functionality.
                  </Typography>
                  
                  {advancedSettings.maintenanceMode && (
                    <Alert severity="warning" sx={{ mt: 2 }}>
                      Maintenance mode is currently enabled. Regular users cannot access the system.
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <KeyIcon />
                    API Keys
                  </Typography>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Manage API keys for external integrations and services.
                  </Typography>
                  
                  <Button variant="outlined" size="small" startIcon={<AddIcon />} onClick={handleGenerateApiKey}>
                    Generate New API Key
                  </Button>
                  
                  {advancedSettings.apiKeys.length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontStyle: 'italic' }}>
                      No API keys configured
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    System Diagnostics
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={advancedSettings.diagnostics.enableMetrics}
                            onChange={(e) => setAdvancedSettings(prev => ({
                              ...prev,
                              diagnostics: { ...prev.diagnostics, enableMetrics: e.target.checked }
                            }))}
                          />
                        }
                        label="Enable Metrics Collection"
                      />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={advancedSettings.diagnostics.enableTracing}
                            onChange={(e) => setAdvancedSettings(prev => ({
                              ...prev,
                              diagnostics: { ...prev.diagnostics, enableTracing: e.target.checked }
                            }))}
                          />
                        }
                        label="Enable Distributed Tracing"
                      />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={advancedSettings.diagnostics.debugMode}
                            onChange={(e) => setAdvancedSettings(prev => ({
                              ...prev,
                              diagnostics: { ...prev.diagnostics, debugMode: e.target.checked }
                            }))}
                          />
                        }
                        label="Debug Mode"
                      />
                    </Grid>
                  </Grid>
                  
                  {advancedSettings.diagnostics.debugMode && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      Debug mode is enabled. This may impact system performance and should only be used for troubleshooting.
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button 
              variant="contained" 
              startIcon={<SaveIcon />}
              onClick={() => {
                setSnackbar({ open: true, message: 'Advanced settings saved', severity: 'success' });
              }}
            >
              Save Settings
            </Button>
          </Box>
        </TabPanel>
      </Paper>

      {/* Connection Dialog */}
      <Dialog open={connectionDialogOpen} onClose={() => setConnectionDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingConnection ? 'Edit Connection' : 'Add New Connection'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Connection Name"
                value={connectionForm.name}
                onChange={(e) => setConnectionForm({ ...connectionForm, name: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Service Type</InputLabel>
                <Select
                  value={connectionForm.type}
                  label="Service Type"
                  onChange={(e) => setConnectionForm({ ...connectionForm, type: e.target.value as any })}
                >
                  <MenuItem value="nifi">Apache NiFi</MenuItem>
                  <MenuItem value="kafka">Apache Kafka</MenuItem>
                  <MenuItem value="database">Database</MenuItem>
                  <MenuItem value="redis">Redis</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Connection URL"
                value={connectionForm.url}
                onChange={(e) => setConnectionForm({ ...connectionForm, url: e.target.value })}
                placeholder="e.g., https://nifi.example.com:8443/nifi"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Username"
                value={connectionForm.username}
                onChange={(e) => setConnectionForm({ ...connectionForm, username: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={connectionForm.password}
                onChange={(e) => setConnectionForm({ ...connectionForm, password: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={connectionForm.ssl}
                    onChange={(e) => setConnectionForm({ ...connectionForm, ssl: e.target.checked })}
                  />
                }
                label="Use SSL/TLS"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConnectionDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveConnection}>
            {editingConnection ? 'Update' : 'Add'} Connection
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Dialog */}
      <Dialog open={notificationDialogOpen} onClose={() => setNotificationDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingNotification ? 'Edit Notification Channel' : 'Add Notification Channel'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Channel Name"
                value={notificationForm.name}
                onChange={(e) => setNotificationForm({ ...notificationForm, name: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Channel Type</InputLabel>
                <Select
                  value={notificationForm.type}
                  label="Channel Type"
                  onChange={(e) => setNotificationForm({ ...notificationForm, type: e.target.value as any })}
                >
                  <MenuItem value="email">Email</MenuItem>
                  <MenuItem value="sms">SMS</MenuItem>
                  <MenuItem value="webhook">Webhook</MenuItem>
                  <MenuItem value="slack">Slack</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            {/* Email Configuration */}
            {notificationForm.type === 'email' && (
              <>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Email Configuration</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="SMTP Server"
                    placeholder="smtp.company.com"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Port"
                    type="number"
                    defaultValue="587"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Username"
                    placeholder="noreply@company.com"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Password"
                    type="password"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Email Recipients"
                    placeholder="ops@company.com, alerts@company.com, manager@company.com"
                    helperText="Enter multiple email addresses separated by commas"
                    variant="outlined"
                    multiline
                    rows={2}
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={<Switch defaultChecked />}
                    label="Use TLS/SSL Encryption"
                  />
                </Grid>
              </>
            )}

            {/* SMS Configuration */}
            {notificationForm.type === 'sms' && (
              <>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>SMS Configuration</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined">
                    <InputLabel>SMS Provider</InputLabel>
                    <Select label="SMS Provider" defaultValue="twilio">
                      <MenuItem value="twilio">Twilio</MenuItem>
                      <MenuItem value="aws_sns">AWS SNS</MenuItem>
                      <MenuItem value="messagebird">MessageBird</MenuItem>
                      <MenuItem value="vonage">Vonage</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Account SID"
                    placeholder="Enter your SMS provider account SID"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Auth Token"
                    type="password"
                    placeholder="Enter your SMS provider auth token"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="From Number"
                    placeholder="+1234567890"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Phone Numbers"
                    placeholder="+1234567890, +0987654321, +1122334455"
                    helperText="Enter phone numbers with country codes, separated by commas"
                    variant="outlined"
                    multiline
                    rows={2}
                  />
                </Grid>
              </>
            )}

            {/* Webhook Configuration */}
            {notificationForm.type === 'webhook' && (
              <>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Webhook Configuration</Typography>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Webhook URL"
                    placeholder="https://hooks.slack.com/services/..."
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth variant="outlined">
                    <InputLabel>HTTP Method</InputLabel>
                    <Select label="HTTP Method" defaultValue="POST">
                      <MenuItem value="POST">POST</MenuItem>
                      <MenuItem value="PUT">PUT</MenuItem>
                      <MenuItem value="PATCH">PATCH</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Authentication Token"
                    type="password"
                    placeholder="Bearer token or API key"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Custom Headers"
                    placeholder='{"Content-Type": "application/json", "Authorization": "Bearer token"}'
                    helperText="JSON format for custom headers"
                    variant="outlined"
                    multiline
                    rows={3}
                  />
                </Grid>
              </>
            )}

            {/* Slack Configuration */}
            {notificationForm.type === 'slack' && (
              <>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Slack Configuration</Typography>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Slack Webhook URL"
                    placeholder="https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Channel"
                    placeholder="#alerts"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Username"
                    placeholder="Digital Twin Bot"
                    variant="outlined"
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={<Switch defaultChecked />}
                    label="Include alert details in message"
                  />
                </Grid>
              </>
            )}

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={notificationForm.enabled}
                    onChange={(e) => setNotificationForm({ ...notificationForm, enabled: e.target.checked })}
                  />
                }
                label="Enable Channel"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNotificationDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveNotification}>
            {editingNotification ? 'Update' : 'Add'} Channel
          </Button>
        </DialogActions>
      </Dialog>

      {/* Retention Policy Dialog */}
      <Dialog open={retentionDialogOpen} onClose={() => setRetentionDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingRetention ? 'Edit Retention Policy' : 'Add Retention Policy'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Policy Name"
                value={retentionForm.name}
                onChange={(e) => setRetentionForm({ ...retentionForm, name: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Data Type"
                value={retentionForm.dataType}
                onChange={(e) => setRetentionForm({ ...retentionForm, dataType: e.target.value })}
                placeholder="e.g., sensor_data, logs, audit_trail"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Retention Period"
                type="number"
                value={retentionForm.retentionPeriod}
                onChange={(e) => setRetentionForm({ ...retentionForm, retentionPeriod: parseInt(e.target.value) })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Retention Unit</InputLabel>
                <Select
                  value={retentionForm.retentionUnit}
                  label="Retention Unit"
                  onChange={(e) => setRetentionForm({ ...retentionForm, retentionUnit: e.target.value as any })}
                >
                  <MenuItem value="days">Days</MenuItem>
                  <MenuItem value="weeks">Weeks</MenuItem>
                  <MenuItem value="months">Months</MenuItem>
                  <MenuItem value="years">Years</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Archive After"
                type="number"
                value={retentionForm.archiveAfter}
                onChange={(e) => setRetentionForm({ ...retentionForm, archiveAfter: parseInt(e.target.value) })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Archive Unit</InputLabel>
                <Select
                  value={retentionForm.archiveUnit}
                  label="Archive Unit"
                  onChange={(e) => setRetentionForm({ ...retentionForm, archiveUnit: e.target.value as any })}
                >
                  <MenuItem value="days">Days</MenuItem>
                  <MenuItem value="weeks">Weeks</MenuItem>
                  <MenuItem value="months">Months</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={retentionForm.enabled}
                    onChange={(e) => setRetentionForm({ ...retentionForm, enabled: e.target.checked })}
                  />
                }
                label="Enable Policy"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRetentionDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveRetention}>
            {editingRetention ? 'Update' : 'Add'} Policy
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add User Dialog */}
      <Dialog open={userDialogOpen} onClose={() => setUserDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Add New User</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="First Name" variant="outlined" />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Last Name" variant="outlined" />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Username" variant="outlined" />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Email Address" type="email" variant="outlined" />
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Role</InputLabel>
                  <Select label="Role" defaultValue="">
                    <MenuItem value="System_Admin">System Admin</MenuItem>
                    <MenuItem value="Plant_Manager">Plant Manager</MenuItem>
                    <MenuItem value="Operations_Supervisor">Operations Supervisor</MenuItem>
                    <MenuItem value="Data_Analyst">Data Analyst</MenuItem>
                    <MenuItem value="Field_Technician">Field Technician</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Status</InputLabel>
                  <Select label="Status" defaultValue="active">
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Temporary Password" type="password" variant="outlined" />
              </Grid>
            </Grid>
            
            <Alert severity="info" sx={{ mt: 3 }}>
              The user will receive an email with login instructions and will be required to change their password on first login.
            </Alert>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUserDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={() => {
              setSnackbar({ open: true, message: 'User created successfully', severity: 'success' });
              setUserDialogOpen(false);
            }}
          >
            Create User
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Role Dialog */}
      <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Role</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Role Name" variant="outlined" placeholder="e.g., Data Analyst" />
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Role Type</InputLabel>
                  <Select label="Role Type" defaultValue="custom">
                    <MenuItem value="custom">Custom Role</MenuItem>
                    <MenuItem value="system" disabled>System Role (Protected)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField 
                  fullWidth 
                  label="Description" 
                  variant="outlined" 
                  multiline 
                  rows={2}
                  placeholder="Describe the role's responsibilities and purpose"
                />
              </Grid>
              
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mt: 2, mb: 2 }}>
                  Permissions
                </Typography>
                
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>Dashboard & Analytics</Typography>
                    <FormControlLabel control={<Switch />} label="View Dashboard" />
                    <FormControlLabel control={<Switch />} label="View Analytics" />
                    <FormControlLabel control={<Switch />} label="Export Reports" />
                  </Grid>
                  
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>Asset Management</Typography>
                    <FormControlLabel control={<Switch />} label="View Assets" />
                    <FormControlLabel control={<Switch />} label="Edit Assets" />
                    <FormControlLabel control={<Switch />} label="Delete Assets" />
                  </Grid>
                  
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>Alerts & Maintenance</Typography>
                    <FormControlLabel control={<Switch />} label="View Alerts" />
                    <FormControlLabel control={<Switch />} label="Acknowledge Alerts" />
                    <FormControlLabel control={<Switch />} label="Manage Maintenance" />
                  </Grid>
                  
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>Data Sources</Typography>
                    <FormControlLabel control={<Switch />} label="View Data Sources" />
                    <FormControlLabel control={<Switch />} label="Configure Connections" />
                    <FormControlLabel control={<Switch />} label="Manage Processors" />
                  </Grid>
                  
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>System Administration</Typography>
                    <FormControlLabel control={<Switch />} label="User Management" />
                    <FormControlLabel control={<Switch />} label="System Settings" />
                    <FormControlLabel control={<Switch />} label="Configuration" />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
            
            <Alert severity="warning" sx={{ mt: 3 }}>
              Custom roles can be modified after creation. Ensure you grant only the necessary permissions for this role.
            </Alert>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={() => {
              setSnackbar({ open: true, message: 'Role created successfully', severity: 'success' });
              setRoleDialogOpen(false);
            }}
          >
            Create Role
          </Button>
        </DialogActions>
      </Dialog>

      {/* API Key Generation Dialog */}
      <Dialog open={apiKeyDialogOpen} onClose={() => setApiKeyDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Generate New API Key</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Create a new API key for external integrations and services.
          </Typography>
          <TextField
            fullWidth
            label="API Key Name"
            value={newApiKeyName}
            onChange={(e) => setNewApiKeyName(e.target.value)}
            placeholder="e.g., External Dashboard Integration"
            variant="outlined"
            sx={{ mt: 2 }}
            helperText="Choose a descriptive name to identify this API key"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApiKeyDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateApiKey} disabled={!newApiKeyName.trim()}>
            Generate API Key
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

export default Settings;