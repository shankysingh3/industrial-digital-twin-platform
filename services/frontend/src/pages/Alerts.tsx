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
  Fab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Alert,
  Snackbar,
  Badge,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  ExpandMore as ExpandMoreIcon,
  Notifications as NotificationsIcon,
  Rule as RuleIcon,
  Timeline as TimelineIcon,
  Assessment as AssessmentIcon,
  Build as BuildIcon,
  Settings as SettingsIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { formatDistanceToNow } from 'date-fns';

interface Alert {
  alert_id: number;
  asset_id?: string;
  asset_name?: string;
  rule_id?: number;
  rule_name?: string;
  alert_type: string;
  severity: string;
  status: string;
  message: string;
  acknowledged: boolean;
  acknowledged_by?: string;
  acknowledged_at?: string;
  created_at: string;
  escalation_level: number;
  data_point?: any;
}

interface AlertRule {
  rule_id: number;
  rule_name: string;
  description?: string;
  asset_id?: string;
  rule_type: string;
  severity: string;
  conditions: {
    [key: string]: any;
  };
  message: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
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
      id={`alert-tabpanel-${index}`}
      aria-labelledby={`alert-tab-${index}`}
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

const Alerts: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [openRuleDialog, setOpenRuleDialog] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [ruleFormData, setRuleFormData] = useState({
    rule_name: '',
    description: '',
    asset_id: '',
    rule_type: 'threshold',
    severity: 'Medium',
    conditions: {} as { [key: string]: any },
    message: '',
    enabled: true
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  const queryClient = useQueryClient();

  // Mock data for alerts
  const { data: alerts, isLoading: alertsLoading } = useQuery(
    'alerts',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return [
        {
          alert_id: 1001,
          asset_id: 'UNIT_001',
          asset_name: 'Distillation Column T-101',
          rule_id: 1,
          rule_name: 'Temperature Threshold',
          alert_type: 'threshold_exceeded',
          severity: 'Critical',
          status: 'Active',
          message: 'Temperature exceeded critical threshold (195°C)',
          acknowledged: false,
          created_at: new Date(Date.now() - 15 * 60000).toISOString(),
          escalation_level: 0,
          data_point: { temperature: 196.5, timestamp: new Date().toISOString() }
        },
        {
          alert_id: 1002,
          asset_id: 'UNIT_004',
          asset_name: 'Primary Clarifier PC-201',
          rule_id: 2,
          rule_name: 'Maintenance Overdue',
          alert_type: 'maintenance_due',
          severity: 'High',
          status: 'Active',
          message: 'Scheduled maintenance overdue by 2 days',
          acknowledged: true,
          acknowledged_by: 'john.doe',
          acknowledged_at: new Date(Date.now() - 30 * 60000).toISOString(),
          created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
          escalation_level: 1
        },
        {
          alert_id: 1003,
          asset_id: 'UNIT_003',
          asset_name: 'Reactor R-201',
          rule_id: 3,
          rule_name: 'Pressure Range Alert',
          alert_type: 'range_violation',
          severity: 'Medium',
          status: 'Resolved',
          message: 'Pressure outside normal operating range',
          acknowledged: true,
          acknowledged_by: 'jane.smith',
          acknowledged_at: new Date(Date.now() - 4 * 3600000).toISOString(),
          created_at: new Date(Date.now() - 4 * 3600000).toISOString(),
          escalation_level: 0
        }
      ];
    },
    { refetchInterval: 10000 }
  );

  // Mock data for alert rules
  const { data: alertRules, isLoading: rulesLoading } = useQuery(
    'alert-rules',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 800));
      return [
        {
          rule_id: 1,
          rule_name: 'Temperature Threshold',
          description: 'Monitor distillation column temperature',
          asset_id: 'UNIT_001',
          rule_type: 'threshold',
          severity: 'Critical',
          conditions: { metric: 'temperature', operator: '>', threshold: 195 },
          message: 'Temperature exceeded critical threshold',
          enabled: true,
          created_at: '2024-01-15T10:30:00Z',
          updated_at: '2024-01-15T10:30:00Z'
        },
        {
          rule_id: 2,
          rule_name: 'Maintenance Overdue',
          description: 'Alert when maintenance is overdue',
          asset_id: 'UNIT_004',
          rule_type: 'heartbeat',
          severity: 'High',
          conditions: { timeout_minutes: 2880 },
          message: 'Scheduled maintenance is overdue',
          enabled: true,
          created_at: '2024-01-16T14:20:00Z',
          updated_at: '2024-01-16T14:20:00Z'
        },
        {
          rule_id: 3,
          rule_name: 'Pressure Range Alert',
          description: 'Monitor reactor pressure range',
          asset_id: 'UNIT_003',
          rule_type: 'range',
          severity: 'Medium',
          conditions: { metric: 'pressure', min: 20, max: 80 },
          message: 'Pressure outside normal operating range',
          enabled: true,
          created_at: '2024-01-17T09:15:00Z',
          updated_at: '2024-01-17T09:15:00Z'
        }
      ];
    }
  );

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'Critical': return <ErrorIcon color="error" />;
      case 'High': return <WarningIcon color="warning" />;
      case 'Medium': return <InfoIcon color="info" />;
      case 'Low': return <CheckCircleIcon color="success" />;
      default: return <InfoIcon />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'error';
      case 'High': return 'warning';
      case 'Medium': return 'info';
      case 'Low': return 'success';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'error';
      case 'Acknowledged': return 'warning';
      case 'Resolved': return 'success';
      default: return 'default';
    }
  };

  const handleAcknowledgeAlert = (alertId: number) => {
    // Update alert data directly in the query cache
    queryClient.setQueryData('alerts', (oldData: Alert[] | undefined): Alert[] => {
      if (!oldData) return [];
      return oldData.map(alert => 
        alert.alert_id === alertId 
          ? { 
              ...alert, 
              acknowledged: true, 
              acknowledged_by: 'current_user',
              acknowledged_at: new Date().toISOString()
            }
          : alert
      );
    });
    setSnackbar({ open: true, message: `Alert ${alertId} acknowledged`, severity: 'success' });
  };

  const handleResolveAlert = (alertId: number) => {
    // Update alert data directly in the query cache
    queryClient.setQueryData('alerts', (oldData: Alert[] | undefined): Alert[] => {
      if (!oldData) return [];
      return oldData.map(alert => 
        alert.alert_id === alertId 
          ? { 
              ...alert, 
              status: 'Resolved',
              acknowledged: true,
              acknowledged_by: 'current_user',
              acknowledged_at: new Date().toISOString()
            }
          : alert
      );
    });
    setSnackbar({ open: true, message: `Alert ${alertId} resolved`, severity: 'success' });
  };

  const handleRuleToggle = (ruleId: number, enabled: boolean) => {
    // Mock toggle functionality
    setSnackbar({ 
      open: true, 
      message: `Rule ${ruleId} ${enabled ? 'enabled' : 'disabled'}`, 
      severity: 'success' 
    });
    queryClient.invalidateQueries('alert-rules');
  };

  const ruleWizardSteps = [
    'Basic Information',
    'Rule Type & Conditions',
    'Alert Configuration',
    'Review & Create'
  ];

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleRuleFormSubmit = () => {
    // Mock create rule
    setSnackbar({ open: true, message: 'Alert rule created successfully', severity: 'success' });
    setOpenRuleDialog(false);
    setActiveStep(0);
    setRuleFormData({
      rule_name: '',
      description: '',
      asset_id: '',
      rule_type: 'threshold',
      severity: 'Medium',
      conditions: {} as { [key: string]: any },
      message: '',
      enabled: true
    });
    queryClient.invalidateQueries('alert-rules');
  };

  const renderRuleConditionsForm = () => {
    switch (ruleFormData.rule_type) {
      case 'threshold':
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Metric Name"
                placeholder="e.g., temperature"
                onChange={(e) => setRuleFormData({
                  ...ruleFormData,
                  conditions: { ...ruleFormData.conditions, metric: e.target.value }
                })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Operator</InputLabel>
                <Select
                  value={ruleFormData.conditions.operator || '>'}
                  label="Operator"
                  onChange={(e) => setRuleFormData({
                    ...ruleFormData,
                    conditions: { ...ruleFormData.conditions, operator: e.target.value }
                  })}
                >
                  <MenuItem value=">">&gt;</MenuItem>
                  <MenuItem value="<">&lt;</MenuItem>
                  <MenuItem value=">=">&gt;=</MenuItem>
                  <MenuItem value="<=">&lt;=</MenuItem>
                  <MenuItem value="==">=</MenuItem>
                  <MenuItem value="!=">!=</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Threshold Value"
                type="number"
                onChange={(e) => setRuleFormData({
                  ...ruleFormData,
                  conditions: { ...ruleFormData.conditions, threshold: parseFloat(e.target.value) }
                })}
              />
            </Grid>
          </Grid>
        );
      case 'range':
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Metric Name"
                placeholder="e.g., pressure"
                onChange={(e) => setRuleFormData({
                  ...ruleFormData,
                  conditions: { ...ruleFormData.conditions, metric: e.target.value }
                })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Min Value"
                type="number"
                onChange={(e) => setRuleFormData({
                  ...ruleFormData,
                  conditions: { ...ruleFormData.conditions, min: parseFloat(e.target.value) }
                })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Max Value"
                type="number"
                onChange={(e) => setRuleFormData({
                  ...ruleFormData,
                  conditions: { ...ruleFormData.conditions, max: parseFloat(e.target.value) }
                })}
              />
            </Grid>
          </Grid>
        );
      case 'heartbeat':
        return (
          <TextField
            fullWidth
            label="Timeout (minutes)"
            type="number"
            helperText="Alert if no data received within this time"
            onChange={(e) => setRuleFormData({
              ...ruleFormData,
              conditions: { timeout_minutes: parseInt(e.target.value) }
            })}
          />
        );
      default:
        return <Typography>Select a rule type to configure conditions</Typography>;
    }
  };

  const activeAlerts = alerts?.filter(alert => alert.status === 'Active') || [];
  const unacknowledgedAlerts = alerts?.filter(alert => !alert.acknowledged) || [];

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Alert Management</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<RuleIcon />} onClick={() => setOpenRuleDialog(true)}>
            Create Rule
          </Button>
        </Box>
      </Box>

      {/* Alert Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Badge badgeContent={activeAlerts.length} color="error">
                  <NotificationsIcon sx={{ fontSize: 40, color: 'error.main', mr: 2 }} />
                </Badge>
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Active Alerts
                  </Typography>
                  <Typography variant="h4">
                    {activeAlerts.length}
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
                    Unacknowledged
                  </Typography>
                  <Typography variant="h4">
                    {unacknowledgedAlerts.length}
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
                <RuleIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Active Rules
                  </Typography>
                  <Typography variant="h4">
                    {alertRules?.filter(rule => rule.enabled).length || 0}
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
                    Critical Alerts
                  </Typography>
                  <Typography variant="h4">
                    {alerts?.filter(alert => alert.severity === 'Critical' && alert.status === 'Active').length || 0}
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
            <Tab label="Active Alerts" />
            <Tab label="Alert Rules" />
            <Tab label="Alert History" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          {alertsLoading ? (
            <Typography>Loading alerts...</Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Severity</TableCell>
                    <TableCell>Asset</TableCell>
                    <TableCell>Alert Type</TableCell>
                    <TableCell>Message</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {alerts?.map((alert) => (
                    <TableRow key={alert.alert_id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          {getSeverityIcon(alert.severity)}
                          <Chip 
                            label={alert.severity} 
                            color={getSeverityColor(alert.severity) as any}
                            size="small"
                            sx={{ ml: 1 }}
                          />
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            {alert.asset_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {alert.asset_id}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{alert.alert_type}</TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {alert.message}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={alert.acknowledged ? 'Acknowledged' : alert.status}
                          color={alert.acknowledged ? 'warning' : getStatusColor(alert.status) as any}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          {!alert.acknowledged && (
                            <Button 
                              size="small" 
                              variant="outlined"
                              onClick={() => handleAcknowledgeAlert(alert.alert_id)}
                            >
                              Acknowledge
                            </Button>
                          )}
                          {alert.status !== 'Resolved' && (
                            <Button 
                              size="small" 
                              variant="contained" 
                              color="success"
                              onClick={() => handleResolveAlert(alert.alert_id)}
                            >
                              Resolve
                            </Button>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {rulesLoading ? (
            <Typography>Loading alert rules...</Typography>
          ) : (
            <List>
              {alertRules?.map((rule) => (
                <Accordion key={rule.rule_id}>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h6">{rule.rule_name}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {rule.description} • {rule.rule_type} rule • {rule.asset_id}
                        </Typography>
                      </Box>
                      <Chip 
                        label={rule.severity} 
                        color={getSeverityColor(rule.severity) as any}
                        size="small"
                        sx={{ mr: 2 }}
                      />
                      <FormControlLabel
                        control={
                          <Switch 
                            checked={rule.enabled}
                            onChange={(e, checked) => handleRuleToggle(rule.rule_id, checked)}
                          />
                        }
                        label=""
                        onClick={(e) => e.stopPropagation()}
                      />
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Divider sx={{ mb: 2 }} />
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Rule Configuration
                        </Typography>
                        <Typography variant="body2">
                          <strong>Type:</strong> {rule.rule_type}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Conditions:</strong> {JSON.stringify(rule.conditions)}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Message:</strong> {rule.message}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Metadata
                        </Typography>
                        <Typography variant="body2">
                          <strong>Created:</strong> {formatDistanceToNow(new Date(rule.created_at), { addSuffix: true })}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Updated:</strong> {formatDistanceToNow(new Date(rule.updated_at), { addSuffix: true })}
                        </Typography>
                      </Grid>
                    </Grid>
                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                      <Button size="small" startIcon={<EditIcon />}>
                        Edit Rule
                      </Button>
                      <Button size="small" startIcon={<PlayIcon />}>
                        Test Rule
                      </Button>
                      <Button size="small" color="error" startIcon={<DeleteIcon />}>
                        Delete
                      </Button>
                    </Box>
                  </AccordionDetails>
                </Accordion>
              ))}
            </List>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom>
            Alert History & Analytics
          </Typography>
          <Typography color="text.secondary">
            Historical alert data, trends, and analytics will be displayed here.
          </Typography>
        </TabPanel>
      </Paper>

      {/* Create Rule Dialog with Wizard */}
      <Dialog open={openRuleDialog} onClose={() => setOpenRuleDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create Alert Rule</DialogTitle>
        <DialogContent>
          <Stepper activeStep={activeStep} orientation="vertical">
            {ruleWizardSteps.map((label, index) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
                <StepContent>
                  {index === 0 && (
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Rule Name"
                          value={ruleFormData.rule_name}
                          onChange={(e) => setRuleFormData({ ...ruleFormData, rule_name: e.target.value })}
                          margin="normal"
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Description"
                          multiline
                          rows={3}
                          value={ruleFormData.description}
                          onChange={(e) => setRuleFormData({ ...ruleFormData, description: e.target.value })}
                          margin="normal"
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Asset ID (optional)"
                          value={ruleFormData.asset_id}
                          onChange={(e) => setRuleFormData({ ...ruleFormData, asset_id: e.target.value })}
                          margin="normal"
                          helperText="Leave empty to apply to all assets"
                        />
                      </Grid>
                    </Grid>
                  )}
                  
                  {index === 1 && (
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <FormControl fullWidth margin="normal">
                          <InputLabel>Rule Type</InputLabel>
                          <Select
                            value={ruleFormData.rule_type}
                            label="Rule Type"
                            onChange={(e) => setRuleFormData({ ...ruleFormData, rule_type: e.target.value })}
                          >
                            <MenuItem value="threshold">Threshold</MenuItem>
                            <MenuItem value="range">Range</MenuItem>
                            <MenuItem value="pattern">Pattern</MenuItem>
                            <MenuItem value="heartbeat">Heartbeat</MenuItem>
                            <MenuItem value="statistical">Statistical</MenuItem>
                            <MenuItem value="composite">Composite</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mt: 2 }}>
                          Rule Conditions
                        </Typography>
                        {renderRuleConditionsForm()}
                      </Grid>
                    </Grid>
                  )}
                  
                  {index === 2 && (
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <FormControl fullWidth margin="normal">
                          <InputLabel>Severity</InputLabel>
                          <Select
                            value={ruleFormData.severity}
                            label="Severity"
                            onChange={(e) => setRuleFormData({ ...ruleFormData, severity: e.target.value })}
                          >
                            <MenuItem value="Critical">Critical</MenuItem>
                            <MenuItem value="High">High</MenuItem>
                            <MenuItem value="Medium">Medium</MenuItem>
                            <MenuItem value="Low">Low</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={ruleFormData.enabled}
                              onChange={(e) => setRuleFormData({ ...ruleFormData, enabled: e.target.checked })}
                            />
                          }
                          label="Enable Rule"
                          sx={{ mt: 2 }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Alert Message"
                          value={ruleFormData.message}
                          onChange={(e) => setRuleFormData({ ...ruleFormData, message: e.target.value })}
                          margin="normal"
                          placeholder="Custom message for when this rule triggers"
                        />
                      </Grid>
                    </Grid>
                  )}
                  
                  {index === 3 && (
                    <Box>
                      <Typography variant="h6" gutterBottom>Review Rule Configuration</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2"><strong>Name:</strong> {ruleFormData.rule_name}</Typography>
                          <Typography variant="body2"><strong>Type:</strong> {ruleFormData.rule_type}</Typography>
                          <Typography variant="body2"><strong>Severity:</strong> {ruleFormData.severity}</Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2"><strong>Asset ID:</strong> {ruleFormData.asset_id || 'All assets'}</Typography>
                          <Typography variant="body2"><strong>Enabled:</strong> {ruleFormData.enabled ? 'Yes' : 'No'}</Typography>
                        </Grid>
                        <Grid item xs={12}>
                          <Typography variant="body2"><strong>Conditions:</strong> {JSON.stringify(ruleFormData.conditions)}</Typography>
                          <Typography variant="body2"><strong>Message:</strong> {ruleFormData.message}</Typography>
                        </Grid>
                      </Grid>
                    </Box>
                  )}
                  
                  <Box sx={{ mb: 2, mt: 2 }}>
                    <div>
                      <Button
                        variant="contained"
                        onClick={index === ruleWizardSteps.length - 1 ? handleRuleFormSubmit : handleNext}
                        sx={{ mt: 1, mr: 1 }}
                      >
                        {index === ruleWizardSteps.length - 1 ? 'Create Rule' : 'Continue'}
                      </Button>
                      <Button
                        disabled={index === 0}
                        onClick={handleBack}
                        sx={{ mt: 1, mr: 1 }}
                      >
                        Back
                      </Button>
                    </div>
                  </Box>
                </StepContent>
              </Step>
            ))}
          </Stepper>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenRuleDialog(false)}>Cancel</Button>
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

export default Alerts;