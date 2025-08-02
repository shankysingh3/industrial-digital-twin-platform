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
  CircularProgress
} from '@mui/material';
import { hierarchyApi, metricsApi, rulesApi, usersApi, HierarchyDefinition, MetricDefinition, RuleTemplate, UserStats } from '../utils/configurationApi';
import {
  Settings as SettingsIcon,
  AccountTree as HierarchyIcon,
  Analytics as MetricsIcon,
  Rule as RulesIcon,
  People as UsersIcon,
  Download as DownloadIcon,
  Upload as UploadIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
  Business as CompanyIcon,
  Domain as IndustryIcon,
  LocationOn as SiteIcon,
  Factory as FacilityIcon,
  Build as EquipmentIcon,
  Sensors as SensorIcon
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
      id={`config-tabpanel-${index}`}
      aria-labelledby={`config-tab-${index}`}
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

// Generate hierarchy levels based on industry template
const generateHierarchyLevels = (templateId: string): HierarchyDefinition[] => {
  const templateConfigs = {
    oil_gas: [
      { level: 1, name: 'Enterprise', code: 'ENT', description: 'Top-level enterprise organization' },
      { level: 2, name: 'Business Unit', code: 'BU', description: 'Business unit or division' },
      { level: 3, name: 'Site', code: 'SITE', description: 'Physical site location' },
      { level: 4, name: 'Area', code: 'AREA', description: 'Process area or facility' },
      { level: 5, name: 'Process Unit', code: 'UNIT', description: 'Process unit or plant' },
      { level: 6, name: 'Equipment', code: 'EQUIP', description: 'Equipment item' },
      { level: 7, name: 'Component', code: 'COMP', description: 'Equipment component' },
      { level: 8, name: 'Instrument', code: 'INST', description: 'Instrument or measurement point' }
    ],
    telecommunications: [
      { level: 1, name: 'Network', code: 'NET', description: 'Network infrastructure' },
      { level: 2, name: 'Region', code: 'REG', description: 'Regional network area' },
      { level: 3, name: 'Site', code: 'SITE', description: 'Network site or facility' },
      { level: 4, name: 'System', code: 'SYS', description: 'Network system' },
      { level: 5, name: 'Equipment', code: 'EQUIP', description: 'Network equipment' },
      { level: 6, name: 'Component', code: 'COMP', description: 'Equipment component' }
    ],
    manufacturing: [
      { level: 1, name: 'Enterprise', code: 'ENT', description: 'Manufacturing enterprise' },
      { level: 2, name: 'Plant', code: 'PLANT', description: 'Manufacturing plant' },
      { level: 3, name: 'Line', code: 'LINE', description: 'Production line' },
      { level: 4, name: 'Station', code: 'STN', description: 'Work station' },
      { level: 5, name: 'Equipment', code: 'EQUIP', description: 'Manufacturing equipment' },
      { level: 6, name: 'Component', code: 'COMP', description: 'Equipment component' },
      { level: 7, name: 'Sensor', code: 'SENS', description: 'Sensor or measurement device' }
    ],
    power_utilities: [
      { level: 1, name: 'Grid', code: 'GRID', description: 'Power grid system' },
      { level: 2, name: 'Substation', code: 'SUB', description: 'Electrical substation' },
      { level: 3, name: 'Feeder', code: 'FEED', description: 'Power feeder line' },
      { level: 4, name: 'Equipment', code: 'EQUIP', description: 'Power equipment' },
      { level: 5, name: 'Component', code: 'COMP', description: 'Equipment component' },
      { level: 6, name: 'Sensor', code: 'SENS', description: 'Monitoring sensor' }
    ],
    mining: [
      { level: 1, name: 'Enterprise', code: 'ENT', description: 'Mining enterprise' },
      { level: 2, name: 'Mine Site', code: 'MINE', description: 'Mining site location' },
      { level: 3, name: 'Area', code: 'AREA', description: 'Mining area or pit' },
      { level: 4, name: 'Process', code: 'PROC', description: 'Mining process' },
      { level: 5, name: 'Equipment', code: 'EQUIP', description: 'Mining equipment' },
      { level: 6, name: 'Component', code: 'COMP', description: 'Equipment component' },
      { level: 7, name: 'Instrument', code: 'INST', description: 'Monitoring instrument' }
    ],
    water_treatment: [
      { level: 1, name: 'System', code: 'SYS', description: 'Water treatment system' },
      { level: 2, name: 'Plant', code: 'PLANT', description: 'Treatment plant' },
      { level: 3, name: 'Process', code: 'PROC', description: 'Treatment process' },
      { level: 4, name: 'Equipment', code: 'EQUIP', description: 'Treatment equipment' },
      { level: 5, name: 'Component', code: 'COMP', description: 'Equipment component' },
      { level: 6, name: 'Sensor', code: 'SENS', description: 'Monitoring sensor' }
    ]
  };

  const config = templateConfigs[templateId as keyof typeof templateConfigs] || templateConfigs.oil_gas;
  const currentTime = new Date().toISOString();
  
  return config.map((level, index) => ({
    id: index + 1,
    tenant_id: 'default',
    level_number: level.level,
    level_name: level.name,
    level_code: level.code,
    level_description: level.description,
    is_required: level.level <= 4, // First 4 levels are usually required
    created_at: currentTime,
    updated_at: currentTime
  }));
};

const ConfigurationPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'info' });

  const [hierarchyLevels, setHierarchyLevels] = useState<HierarchyDefinition[]>([]);
  const [metricDefinitions, setMetricDefinitions] = useState<MetricDefinition[]>([]);
  const [ruleTemplates, setRuleTemplates] = useState<RuleTemplate[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(null);

  const [openDialog, setOpenDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [currentIndustryTemplate, setCurrentIndustryTemplate] = useState<string>('oil_gas');

  // Define industry templates
  const industryTemplates = [
    { id: 'oil_gas', name: 'Oil & Gas', levels: 8, hierarchy: 'Enterprise → Business Unit → Site → Area → Process Unit → Equipment → Component → Instrument' },
    { id: 'telecommunications', name: 'Telecommunications', levels: 6, hierarchy: 'Network → Region → Site → System → Equipment → Component' },
    { id: 'manufacturing', name: 'Manufacturing', levels: 7, hierarchy: 'Enterprise → Plant → Line → Station → Equipment → Component → Sensor' },
    { id: 'power_utilities', name: 'Power & Utilities', levels: 6, hierarchy: 'Grid → Substation → Feeder → Equipment → Component → Sensor' },
    { id: 'mining', name: 'Mining & Metals', levels: 7, hierarchy: 'Enterprise → Mine Site → Area → Process → Equipment → Component → Instrument' },
    { id: 'water_treatment', name: 'Water Treatment', levels: 6, hierarchy: 'System → Plant → Process → Equipment → Component → Sensor' }
  ];
  
  // Metric management states
  const [metricDialogOpen, setMetricDialogOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState<MetricDefinition | null>(null);
  
  // Rule template management states
  const [ruleTemplateDialogOpen, setRuleTemplateDialogOpen] = useState(false);
  const [ruleConfigDialogOpen, setRuleConfigDialogOpen] = useState(false);
  const [rulePreviewDialogOpen, setRulePreviewDialogOpen] = useState(false);
  const [editingRuleTemplate, setEditingRuleTemplate] = useState<RuleTemplate | null>(null);
  const [selectedRuleTemplate, setSelectedRuleTemplate] = useState<RuleTemplate | null>(null);
  const [metricForm, setMetricForm] = useState({
    metric_code: '',
    metric_name: '',
    metric_description: '',
    metric_category: 'Process',
    unit: '',
    data_type: 'float',
    aggregation_method: 'average',
    use_case: '',
    is_active: true
  });

  const [ruleTemplateForm, setRuleTemplateForm] = useState({
    template_name: '',
    description: '',
    rule_type: 'threshold',
    severity: 'Medium',
    category: 'Process',
    conditions: {
      metric: '',
      operator: '>',
      threshold: 0,
      time_window: 5,
      evaluation_frequency: 60
    },
    message_template: '',
    escalation_rules: {
      escalate_after_minutes: 15,
      escalation_levels: ['email', 'sms', 'call']
    },
    is_active: true
  });

  // Load data on component mount
  useEffect(() => {
    // Add a small delay to ensure component is fully mounted
    const timeoutId = setTimeout(() => {
      loadConfigurationData();
    }, 100);
    
    return () => clearTimeout(timeoutId);
  }, []);

  // Safe JSON parsing utility
  const safeJsonParse = (value: any, fallback: string = 'Invalid data format') => {
    try {
      // Handle null, undefined, empty strings
      if (!value || value === 'undefined' || value === 'null') {
        return fallback;
      }
      
      // If it's already an object, stringify it
      if (typeof value === 'object') {
        return JSON.stringify(value, null, 2);
      }
      
      // If it's a string, try to parse it
      if (typeof value === 'string') {
        if (value.trim() === '' || value === 'undefined' || value === 'null') {
          return fallback;
        }
        return JSON.stringify(JSON.parse(value), null, 2);
      }
      
      return fallback;
    } catch (error) {
      console.error('JSON parsing error:', error, 'Value:', value);
      return fallback;
    }
  };

  const loadConfigurationData = async () => {
    setLoading(true);
    try {
      // Mock data until backend configuration service is available
      const mockHierarchyData = [
        { id: 1, tenant_id: 'default', level_number: 1, level_name: 'Company', level_code: 'COMP', level_description: 'Top-level company', is_required: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: 2, tenant_id: 'default', level_number: 2, level_name: 'Division', level_code: 'DIV', level_description: 'Business division', is_required: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: 3, tenant_id: 'default', level_number: 3, level_name: 'Site', level_code: 'SITE', level_description: 'Physical site location', is_required: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: 4, tenant_id: 'default', level_number: 4, level_name: 'Facility', level_code: 'FAC', level_description: 'Processing facility', is_required: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: 5, tenant_id: 'default', level_number: 5, level_name: 'Process Unit', level_code: 'UNIT', level_description: 'Process unit', is_required: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: 6, tenant_id: 'default', level_number: 6, level_name: 'Equipment', level_code: 'EQUIP', level_description: 'Equipment item', is_required: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: 7, tenant_id: 'default', level_number: 7, level_name: 'Component', level_code: 'COMP', level_description: 'Equipment component', is_required: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: 8, tenant_id: 'default', level_number: 8, level_name: 'Sensor', level_code: 'SENS', level_description: 'Sensor or measurement point', is_required: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      ];

      const mockMetricData = [
        { 
          metric_id: 1, 
          metric_code: 'TEMP', 
          metric_name: 'Temperature', 
          metric_category: 'Process', 
          unit: '°C', 
          data_type: 'float',
          aggregation_method: 'average',
          use_case: 'Emissions', 
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        { 
          metric_id: 2, 
          metric_code: 'PRES', 
          metric_name: 'Pressure', 
          metric_category: 'Process', 
          unit: 'bar', 
          data_type: 'float',
          aggregation_method: 'average',
          use_case: 'Energy', 
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        { 
          metric_id: 3, 
          metric_code: 'FLOW', 
          metric_name: 'Flow Rate', 
          metric_category: 'Process', 
          unit: 'm³/h', 
          data_type: 'float',
          aggregation_method: 'sum',
          use_case: 'Water Quality', 
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        { 
          metric_id: 4, 
          metric_code: 'CO2', 
          metric_name: 'Carbon Dioxide', 
          metric_category: 'Emissions', 
          unit: 'kg/h', 
          data_type: 'float',
          aggregation_method: 'sum',
          use_case: 'Emissions', 
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        { 
          metric_id: 5, 
          metric_code: 'CH4', 
          metric_name: 'Methane', 
          metric_category: 'Emissions', 
          unit: 'kg/h', 
          data_type: 'float',
          aggregation_method: 'sum',
          use_case: 'Emissions', 
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ];

      const mockRuleTemplates = [
        { 
          template_id: 1, 
          template_name: 'High Temperature Alert', 
          template_code: 'HIGH_TEMP_001',
          template_description: 'Alert when temperature exceeds threshold', 
          template_category: 'Process', 
          rule_type: 'Threshold', 
          condition_logic: {
            metric: 'temperature',
            operator: '>',
            threshold: 85,
            time_window: 5,
            evaluation_frequency: 60
          },
          action_logic: {
            notification_type: 'email',
            message_template: 'Temperature exceeded threshold: {value}°C',
            escalate_after: 15
          },
          escalation_rules: {
            escalate_after_minutes: 15,
            escalation_levels: ['email', 'sms', 'call']
          },
          severity_level: 'High',
          priority: 1,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        { 
          template_id: 2, 
          template_name: 'Low Pressure Warning', 
          template_code: 'LOW_PRES_001',
          template_description: 'Warning when pressure drops below minimum', 
          template_category: 'Process', 
          rule_type: 'Threshold', 
          condition_logic: {
            metric: 'pressure',
            operator: '<',
            threshold: 20,
            time_window: 10,
            evaluation_frequency: 120
          },
          action_logic: {
            notification_type: 'dashboard',
            message_template: 'Pressure below minimum: {value} bar',
            escalate_after: 30
          },
          escalation_rules: {
            escalate_after_minutes: 30,
            escalation_levels: ['email']
          },
          severity_level: 'Medium',
          priority: 2,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ];

      const mockUserStats = { 
        active_users: 12, 
        total_users: 25, 
        inactive_users: 8,
        locked_users: 2,
        users_by_role: { 'System_Admin': 3, 'Plant_Manager': 5, 'Operations_Supervisor': 8, 'Maintenance_Tech': 6, 'Safety_Officer': 3 },
        users_by_department: { 'Operations': 12, 'Maintenance': 6, 'Safety': 4, 'IT': 3 },
        recent_logins: 18
      };

      setHierarchyLevels(mockHierarchyData);
      setMetricDefinitions(mockMetricData);
      setRuleTemplates(mockRuleTemplates);
      setUserStats(mockUserStats);

    } catch (error) {
      console.error('Failed to load configuration data:', error);
      setSnackbar({ 
        open: true, 
        message: 'Failed to load configuration data', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleTemplateDownload = async () => {
    // Mock download functionality
    setSnackbar({ 
      open: true, 
      message: 'Asset template downloaded successfully', 
      severity: 'success' 
    });
  };

  const handleTemplateUpload = () => {
    setOpenDialog(true);
  };

  const handleApplyTemplate = async (template: string) => {
    setLoading(true);
    try {
      // Mock template application - simulate the template being applied
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSelectedTemplate(template);
      setSnackbar({ 
        open: true, 
        message: `Applied ${template} template successfully`, 
        severity: 'success' 
      });
    } catch (error) {
      console.error('Failed to apply template:', error);
      setSnackbar({ 
        open: true, 
        message: 'Failed to apply template', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  // Metric management functions
  const handleOpenMetricDialog = (metric?: MetricDefinition) => {
    if (metric) {
      setEditingMetric(metric);
      setMetricForm({
        metric_code: metric.metric_code,
        metric_name: metric.metric_name,
        metric_description: metric.metric_description || '',
        metric_category: metric.metric_category,
        unit: metric.unit,
        data_type: metric.data_type,
        aggregation_method: metric.aggregation_method,
        use_case: metric.use_case || '',
        is_active: metric.is_active
      });
    } else {
      setEditingMetric(null);
      setMetricForm({
        metric_code: '',
        metric_name: '',
        metric_description: '',
        metric_category: 'Process',
        unit: '',
        data_type: 'float',
        aggregation_method: 'average',
        use_case: '',
        is_active: true
      });
    }
    setMetricDialogOpen(true);
  };

  const handleSaveMetric = () => {
    // Update or create metric in state
    if (editingMetric) {
      setMetricDefinitions(prev => prev.map(m => 
        m.metric_id === editingMetric.metric_id 
          ? { ...editingMetric, ...metricForm } 
          : m
      ));
      setSnackbar({ open: true, message: 'Metric updated successfully', severity: 'success' });
    } else {
      const newMetric: MetricDefinition = {
        metric_id: Date.now(),
        ...metricForm,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setMetricDefinitions(prev => [...prev, newMetric]);
      setSnackbar({ open: true, message: 'Metric created successfully', severity: 'success' });
    }
    setMetricDialogOpen(false);
    setEditingMetric(null);
  };

  // Rule template management functions
  const handleCreateRuleTemplate = () => {
    setEditingRuleTemplate(null);
    setRuleTemplateForm({
      template_name: '',
      description: '',
      rule_type: 'threshold',
      severity: 'Medium',
      category: 'Process',
      conditions: {
        metric: '',
        operator: '>',
        threshold: 0,
        time_window: 5,
        evaluation_frequency: 60
      },
      message_template: '',
      escalation_rules: {
        escalate_after_minutes: 15,
        escalation_levels: ['email', 'sms', 'call']
      },
      is_active: true
    });
    setRuleTemplateDialogOpen(true);
  };

  const handleConfigureRule = (templateId: number) => {
    const template = ruleTemplates.find(t => t.template_id === templateId);
    if (template) {
      setSelectedRuleTemplate(template);
      setRuleConfigDialogOpen(true);
    }
  };

  const handlePreviewRule = (templateId: number) => {
    const template = ruleTemplates.find(t => t.template_id === templateId);
    if (template) {
      setSelectedRuleTemplate(template);
      setRulePreviewDialogOpen(true);
    }
  };

  const handleSaveRuleTemplate = () => {
    // Mock save functionality
    setSnackbar({ open: true, message: 'Rule template created successfully', severity: 'success' });
    setRuleTemplateDialogOpen(false);
  };

  const getLevelIcon = (levelNumber: number) => {
    switch (levelNumber) {
      case 1: return <CompanyIcon />;
      case 2: return <IndustryIcon />;
      case 3: return <SiteIcon />;
      case 4: return <FacilityIcon />;
      case 5: case 6: case 7: return <EquipmentIcon />;
      case 8: return <SensorIcon />;
      default: return <SettingsIcon />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Emissions': return 'error';
      case 'Energy': return 'warning';
      case 'Water Quality': return 'info';
      case 'Chemical': return 'secondary';
      case 'Chemical Safety': return 'error';
      default: return 'default';
    }
  };

  // Don't render until data is initialized
  if (!hierarchyLevels || !metricDefinitions || !ruleTemplates) {
    return (
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Platform Configuration</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button 
            variant="outlined" 
            startIcon={<DownloadIcon />}
            onClick={handleTemplateDownload}
          >
            Download Asset Template
          </Button>
          <Button 
            variant="contained" 
            startIcon={<UploadIcon />}
            onClick={handleTemplateUpload}
          >
            Upload Template
          </Button>
        </Box>
      </Box>

      <Paper sx={{ width: '100%', typography: 'body1' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab icon={<HierarchyIcon />} label="Asset Hierarchy" />
            <Tab icon={<MetricsIcon />} label="Metrics" />
            <Tab icon={<RulesIcon />} label="Rule Templates" />
            <Tab icon={<UsersIcon />} label="User Management" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Asset Hierarchy Configuration
              </Typography>
              <Typography color="text.secondary">
                Define the organizational structure for your industrial assets using industry-specific templates.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<IndustryIcon />} onClick={() => setOpenDialog(true)}>
              Select Industry Template
            </Button>
          </Box>

          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IndustryIcon color="primary" />
                    Current Industry
                  </Typography>
                  <Typography variant="h4" color="primary.main">
                    {industryTemplates.find(t => t.id === currentIndustryTemplate)?.name || 'Oil & Gas'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {industryTemplates.find(t => t.id === currentIndustryTemplate)?.levels || 8}-Level Hierarchy Template
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <HierarchyIcon color="success" />
                    Hierarchy Levels
                  </Typography>
                  <Typography variant="h4" color="success.main">
                    {industryTemplates.find(t => t.id === currentIndustryTemplate)?.levels || 8}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {industryTemplates.find(t => t.id === currentIndustryTemplate)?.hierarchy || 'Enterprise → Facility → Equipment'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <EquipmentIcon color="warning" />
                    Assets Configured
                  </Typography>
                  <Typography variant="h4" color="warning.main">2,847</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Across all hierarchy levels
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Typography variant="h6" gutterBottom>
            Current Hierarchy Structure
          </Typography>
          
          <List>
            {hierarchyLevels.filter(level => level && level.id).map((level) => (
              <ListItem key={level.id}>
                <ListItemIcon>
                  {getLevelIcon(level.level_number)}
                </ListItemIcon>
                <ListItemText
                  primary={`${level.level_number}. ${level.level_name || 'Unnamed Level'}`}
                  secondary={`${level.level_code || 'N/A'} - ${level.level_description || 'No description'}`}
                />
                <Chip 
                  label={level.is_required ? 'Required' : 'Optional'} 
                  color={level.is_required ? 'primary' : 'default'}
                  size="small"
                />
              </ListItem>
            ))}
          </List>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Metric Definitions
              </Typography>
              <Typography color="text.secondary">
                Configure metrics for monitoring industrial processes and ESG compliance.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenMetricDialog()}>
              Add Custom Metric
            </Button>
          </Box>
          
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Unit</TableCell>
                  <TableCell>Use Case</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {metricDefinitions.filter(metric => metric && metric.metric_id).map((metric) => (
                  <TableRow key={metric.metric_id}>
                    <TableCell>
                      <Typography fontFamily="monospace">{metric.metric_code || 'N/A'}</Typography>
                    </TableCell>
                    <TableCell>{metric.metric_name || 'Unnamed Metric'}</TableCell>
                    <TableCell>
                      <Chip 
                        label={metric.metric_category || 'Uncategorized'}
                        color={getCategoryColor(metric.metric_category || 'default') as any}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography fontFamily="monospace">{metric.unit || 'N/A'}</Typography>
                    </TableCell>
                    <TableCell>{metric.use_case || 'N/A'}</TableCell>
                    <TableCell>
                      <Switch checked={metric.is_active || false} size="small" />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" onClick={() => handleOpenMetricDialog(metric)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton size="small">
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Rule Templates
              </Typography>
              <Typography color="text.secondary" paragraph>
                Pre-configured rule templates for common monitoring scenarios in oil & gas operations.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreateRuleTemplate}>
              Create Custom Rule Template
            </Button>
          </Box>
          
          <Grid container spacing={3}>
            {ruleTemplates.filter(template => template && template.template_id).map((template) => (
              <Grid item xs={12} md={6} key={template.template_id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="h6">
                        {template.template_name || 'Unnamed Template'}
                      </Typography>
                      <Switch checked={template.is_active || false} size="small" />
                    </Box>
                    <Typography color="text.secondary" paragraph>
                      {template.template_description || 'No description available'}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                      <Chip 
                        label={template.template_category || 'Uncategorized'}
                        color={getCategoryColor(template.template_category || 'default') as any}
                        size="small"
                      />
                      <Chip label={template.rule_type || 'Unknown'} variant="outlined" size="small" />
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" variant="outlined" onClick={() => handleConfigureRule(template.template_id)}>
                        Configure
                      </Button>
                      <Button size="small" variant="text" onClick={() => handlePreviewRule(template.template_id)}>
                        Preview
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Typography variant="h6" gutterBottom>
            User Management Overview
          </Typography>
          <Typography color="text.secondary" paragraph>
            User statistics and management for the digital twin platform.
          </Typography>
          
          {userStats && (
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Total Users
                    </Typography>
                    <Typography variant="h4">
                      {userStats.total_users}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Active Users
                    </Typography>
                    <Typography variant="h4" color="primary">
                      {userStats.active_users}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Recent Logins
                    </Typography>
                    <Typography variant="h4" color="success.main">
                      {userStats.recent_logins}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom>
                      Locked Users
                    </Typography>
                    <Typography variant="h4" color="error.main">
                      {userStats.locked_users}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}
        </TabPanel>
      </Paper>

      {/* Template Upload Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Apply Configuration Template</DialogTitle>
        <DialogContent>
          <Typography paragraph>
            Choose a configuration template to apply to your platform:
          </Typography>
          <FormControl fullWidth margin="normal">
            <InputLabel>Template</InputLabel>
            <Select value={selectedTemplate} label="Template" onChange={(e) => setSelectedTemplate(e.target.value)}>
              <MenuItem value="oil_gas">Oil & Gas Operations</MenuItem>
              <MenuItem value="petrochemical">Petrochemical Processing</MenuItem>
              <MenuItem value="refinery">Refinery Operations</MenuItem>
              <MenuItem value="offshore">Offshore Platform</MenuItem>
              <MenuItem value="pipeline">Pipeline Operations</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => handleApplyTemplate(selectedTemplate)} disabled={!selectedTemplate}>
            Apply Template
          </Button>
        </DialogActions>
      </Dialog>

      {/* Metric Creation/Edit Dialog */}
      <Dialog open={metricDialogOpen} onClose={() => setMetricDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingMetric ? 'Edit Metric' : 'Create Custom Metric'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Metric Code"
                value={metricForm.metric_code}
                onChange={(e) => setMetricForm({ ...metricForm, metric_code: e.target.value })}
                placeholder="e.g., TEMP, PRES, FLOW"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Metric Name"
                value={metricForm.metric_name}
                onChange={(e) => setMetricForm({ ...metricForm, metric_name: e.target.value })}
                placeholder="e.g., Temperature, Pressure"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={2}
                value={metricForm.metric_description}
                onChange={(e) => setMetricForm({ ...metricForm, metric_description: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={metricForm.metric_category}
                  label="Category"
                  onChange={(e) => setMetricForm({ ...metricForm, metric_category: e.target.value })}
                >
                  <MenuItem value="Process">Process</MenuItem>
                  <MenuItem value="Emissions">Emissions</MenuItem>
                  <MenuItem value="Energy">Energy</MenuItem>
                  <MenuItem value="Water Quality">Water Quality</MenuItem>
                  <MenuItem value="Chemical">Chemical</MenuItem>
                  <MenuItem value="Chemical Safety">Chemical Safety</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Unit"
                value={metricForm.unit}
                onChange={(e) => setMetricForm({ ...metricForm, unit: e.target.value })}
                placeholder="e.g., °C, bar, m³/h"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Data Type</InputLabel>
                <Select
                  value={metricForm.data_type}
                  label="Data Type"
                  onChange={(e) => setMetricForm({ ...metricForm, data_type: e.target.value })}
                >
                  <MenuItem value="float">Float</MenuItem>
                  <MenuItem value="integer">Integer</MenuItem>
                  <MenuItem value="boolean">Boolean</MenuItem>
                  <MenuItem value="string">String</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Aggregation Method</InputLabel>
                <Select
                  value={metricForm.aggregation_method}
                  label="Aggregation Method"
                  onChange={(e) => setMetricForm({ ...metricForm, aggregation_method: e.target.value })}
                >
                  <MenuItem value="average">Average</MenuItem>
                  <MenuItem value="sum">Sum</MenuItem>
                  <MenuItem value="min">Minimum</MenuItem>
                  <MenuItem value="max">Maximum</MenuItem>
                  <MenuItem value="count">Count</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Use Case"
                value={metricForm.use_case}
                onChange={(e) => setMetricForm({ ...metricForm, use_case: e.target.value })}
                placeholder="e.g., Emissions, Energy, Water Quality"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Switch checked={metricForm.is_active} onChange={(e) => setMetricForm({ ...metricForm, is_active: e.target.checked })} />}
                label="Active"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMetricDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveMetric}>
            {editingMetric ? 'Update' : 'Create'} Metric
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rule Template Creation Dialog */}
      <Dialog open={ruleTemplateDialogOpen} onClose={() => setRuleTemplateDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>Create Custom Rule Template</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Template Name"
                value={ruleTemplateForm.template_name}
                onChange={(e) => setRuleTemplateForm({ ...ruleTemplateForm, template_name: e.target.value })}
                placeholder="e.g., High Temperature Alert"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Rule Type</InputLabel>
                <Select
                  value={ruleTemplateForm.rule_type}
                  label="Rule Type"
                  onChange={(e) => setRuleTemplateForm({ ...ruleTemplateForm, rule_type: e.target.value })}
                >
                  <MenuItem value="threshold">Threshold</MenuItem>
                  <MenuItem value="range">Range</MenuItem>
                  <MenuItem value="pattern">Pattern</MenuItem>
                  <MenuItem value="statistical">Statistical</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={2}
                value={ruleTemplateForm.description}
                onChange={(e) => setRuleTemplateForm({ ...ruleTemplateForm, description: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Severity</InputLabel>
                <Select
                  value={ruleTemplateForm.severity}
                  label="Severity"
                  onChange={(e) => setRuleTemplateForm({ ...ruleTemplateForm, severity: e.target.value })}
                >
                  <MenuItem value="Critical">Critical</MenuItem>
                  <MenuItem value="High">High</MenuItem>
                  <MenuItem value="Medium">Medium</MenuItem>
                  <MenuItem value="Low">Low</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={ruleTemplateForm.category}
                  label="Category"
                  onChange={(e) => setRuleTemplateForm({ ...ruleTemplateForm, category: e.target.value })}
                >
                  <MenuItem value="Process">Process</MenuItem>
                  <MenuItem value="Emissions">Emissions</MenuItem>
                  <MenuItem value="Energy">Energy</MenuItem>
                  <MenuItem value="Chemical Safety">Chemical Safety</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControlLabel
                control={<Switch checked={ruleTemplateForm.is_active} onChange={(e) => setRuleTemplateForm({ ...ruleTemplateForm, is_active: e.target.checked })} />}
                label="Active"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Message Template"
                value={ruleTemplateForm.message_template}
                onChange={(e) => setRuleTemplateForm({ ...ruleTemplateForm, message_template: e.target.value })}
                placeholder="e.g., {metric} exceeded threshold: {value} {unit}"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRuleTemplateDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveRuleTemplate}>
            Create Rule Template
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rule Template Configuration Dialog */}
      <Dialog open={ruleConfigDialogOpen} onClose={() => setRuleConfigDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Configure Rule Template: {selectedRuleTemplate?.template_name}</DialogTitle>
        <DialogContent>
          {selectedRuleTemplate && (
            <Box sx={{ mt: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Template Name"
                    defaultValue={selectedRuleTemplate.template_name}
                    margin="normal"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth margin="normal">
                    <InputLabel>Severity Level</InputLabel>
                    <Select defaultValue={selectedRuleTemplate.severity_level}>
                      <MenuItem value="Critical">Critical</MenuItem>
                      <MenuItem value="High">High</MenuItem>
                      <MenuItem value="Medium">Medium</MenuItem>
                      <MenuItem value="Low">Low</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    multiline
                    rows={3}
                    defaultValue={selectedRuleTemplate.template_description}
                    margin="normal"
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={<Switch defaultChecked={selectedRuleTemplate.is_active} />}
                    label="Active"
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRuleConfigDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => {
            setSnackbar({ open: true, message: 'Rule template configuration updated', severity: 'success' });
            setRuleConfigDialogOpen(false);
          }}>
            Save Configuration
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rule Template Preview Dialog */}
      <Dialog open={rulePreviewDialogOpen} onClose={() => setRulePreviewDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Preview Rule Template: {selectedRuleTemplate?.template_name}</DialogTitle>
        <DialogContent>
          {selectedRuleTemplate && (
            <Box sx={{ mt: 2 }}>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Template Details</Typography>
                  <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                    <Typography variant="body2"><strong>Name:</strong> {selectedRuleTemplate.template_name}</Typography>
                    <Typography variant="body2"><strong>Type:</strong> {selectedRuleTemplate.rule_type}</Typography>
                    <Typography variant="body2"><strong>Severity:</strong> {selectedRuleTemplate.severity_level}</Typography>
                    <Typography variant="body2"><strong>Category:</strong> {selectedRuleTemplate.template_category}</Typography>
                    <Typography variant="body2"><strong>Status:</strong> {selectedRuleTemplate.is_active ? 'Active' : 'Inactive'}</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Description</Typography>
                  <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                    <Typography variant="body2">
                      {selectedRuleTemplate.template_description || 'No description provided'}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Rule Conditions</Typography>
                  <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                    <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap' }}>
                      {safeJsonParse(selectedRuleTemplate.condition_logic, 'No condition logic defined')}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Action Logic</Typography>
                  <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                    <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap' }}>
                      {safeJsonParse(selectedRuleTemplate.action_logic, 'No action logic defined')}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Escalation Rules</Typography>
                  <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                    <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap' }}>
                      {safeJsonParse(selectedRuleTemplate.escalation_rules, 'No escalation rules defined')}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRulePreviewDialogOpen(false)}>Close</Button>
          <Button variant="outlined" onClick={() => {
            setRulePreviewDialogOpen(false);
            handleConfigureRule(selectedRuleTemplate?.template_id || 0);
          }}>
            Configure
          </Button>
        </DialogActions>
      </Dialog>

      {/* Industry Template Selection Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Select Industry Template</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" paragraph>
            Choose an industry-specific hierarchy template to configure your asset structure.
          </Typography>
          
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <Card 
                sx={{ 
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  border: selectedTemplate === 'oil_gas' ? 2 : 0,
                  borderColor: 'primary.main'
                }}
                onClick={() => setSelectedTemplate('oil_gas')}
              >
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IndustryIcon color="primary" />
                    Oil & Gas
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    8-Level Hierarchy: Enterprise → Business Unit → Site → Area → Process Unit → Equipment → Component → Instrument
                  </Typography>
                  {currentIndustryTemplate === 'oil_gas' && <Chip label="Current" color="primary" size="small" />}
                  <Chip label="8 Levels" variant="outlined" size="small" sx={{ ml: 1 }} />
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card 
                sx={{ 
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  border: selectedTemplate === 'telecommunications' ? 2 : 0,
                  borderColor: 'primary.main'
                }}
                onClick={() => setSelectedTemplate('telecommunications')}
              >
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <SensorIcon color="info" />
                    Telecommunications
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    6-Tier Hierarchy: Network → Region → Site → System → Equipment → Component
                  </Typography>
                  {currentIndustryTemplate === 'telecommunications' && <Chip label="Current" color="primary" size="small" />}
                  <Chip label="6 Levels" variant="outlined" size="small" sx={{ ml: currentIndustryTemplate === 'telecommunications' ? 1 : 0 }} />
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card 
                sx={{ 
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  border: selectedTemplate === 'manufacturing' ? 2 : 0,
                  borderColor: 'primary.main'
                }}
                onClick={() => setSelectedTemplate('manufacturing')}
              >
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <FacilityIcon color="success" />
                    Manufacturing
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    7-Level Hierarchy: Corporation → Plant → Area → Line → Workstation → Equipment → Device
                  </Typography>
                  <Chip label="7 Levels" variant="outlined" size="small" />
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card 
                sx={{ 
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  border: selectedTemplate === 'power_utilities' ? 2 : 0,
                  borderColor: 'primary.main'
                }}
                onClick={() => setSelectedTemplate('power_utilities')}
              >
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <EquipmentIcon color="warning" />
                    Power & Utilities
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    6-Level Hierarchy: Utility → Region → Substation → System → Equipment → Component
                  </Typography>
                  <Chip label="6 Levels" variant="outlined" size="small" />
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card 
                sx={{ 
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  border: selectedTemplate === 'mining' ? 2 : 0,
                  borderColor: 'primary.main'
                }}
                onClick={() => setSelectedTemplate('mining')}
              >
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CompanyIcon color="error" />
                    Mining
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    7-Level Hierarchy: Company → Mine → Pit/Underground → Process → Equipment → System → Component
                  </Typography>
                  <Chip label="7 Levels" variant="outlined" size="small" />
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card 
                sx={{ 
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                  border: selectedTemplate === 'water_treatment' ? 2 : 0,
                  borderColor: 'primary.main'
                }}
                onClick={() => setSelectedTemplate('water_treatment')}
              >
                <CardContent>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <SiteIcon color="info" />
                    Water Treatment
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    5-Level Hierarchy: Authority → Plant → Process → Equipment → Instrument
                  </Typography>
                  <Chip label="5 Levels" variant="outlined" size="small" />
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {selectedTemplate && (
            <Alert severity="info" sx={{ mt: 3 }}>
              <Typography variant="body2">
                Applying this template will update your asset hierarchy structure. 
                Existing assets will be migrated to the new structure where possible.
              </Typography>
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            disabled={!selectedTemplate}
            onClick={() => {
              // Apply the selected template
              const templateData = industryTemplates.find(t => t.id === selectedTemplate);
              if (templateData) {
                setCurrentIndustryTemplate(selectedTemplate);
                
                // Generate hierarchy levels based on selected template
                const templateHierarchyLevels = generateHierarchyLevels(selectedTemplate);
                setHierarchyLevels(templateHierarchyLevels);
              }
              
              setSnackbar({ 
                open: true, 
                message: `${templateData?.name || selectedTemplate.replace('_', ' ').toUpperCase()} industry template applied successfully!`, 
                severity: 'success' 
              });
              setOpenDialog(false);
              // Don't reset selectedTemplate so it stays selected
            }}
          >
            Apply Template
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

export default ConfigurationPage;