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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Fab,
  Badge,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemAvatar,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Alert,
  Snackbar,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  LinearProgress,
  Divider
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Build as BuildIcon,
  Schedule as ScheduleIcon,
  Person as PersonIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Pending as PendingIcon,
  CalendarToday as CalendarIcon,
  Timeline as TimelineIcon,
  Inventory as InventoryIcon,
  TrendingUp as TrendingUpIcon,
  Refresh as RefreshIcon,
  Print as PrintIcon,
  Download as DownloadIcon,
  ExpandMore as ExpandMoreIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Close as CloseIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { formatDistanceToNow, format, addDays, addWeeks, addMonths } from 'date-fns';

interface WorkOrder {
  work_order_id: string;
  asset_id: string;
  asset_name: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  maintenance_type: string;
  scheduled_date: string;
  estimated_duration: number;
  assigned_technician: string;
  parts_required: any[];
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

interface MaintenanceSchedule {
  schedule_id: string;
  asset_id: string;
  asset_name: string;
  maintenance_type: string;
  frequency: string;
  frequency_value: number;
  next_due_date: string;
  last_completed: string;
  estimated_duration: number;
  assigned_team: string;
  enabled: boolean;
  description?: string;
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
      id={`maintenance-tabpanel-${index}`}
      aria-labelledby={`maintenance-tab-${index}`}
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

const Maintenance: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [openWorkOrderDialog, setOpenWorkOrderDialog] = useState(false);
  const [openScheduleDialog, setOpenScheduleDialog] = useState(false);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<MaintenanceSchedule | null>(null);
  const [workOrderFormData, setWorkOrderFormData] = useState({
    asset_id: '',
    title: '',
    description: '',
    priority: 'Medium',
    maintenance_type: 'Preventive',
    scheduled_date: new Date().toISOString(),
    estimated_duration: 2,
    assigned_technician: ''
  });
  const [scheduleFormData, setScheduleFormData] = useState({
    asset_id: '',
    maintenance_type: 'Preventive',
    frequency: 'Monthly',
    frequency_value: 1,
    estimated_duration: 2,
    assigned_team: '',
    enabled: true,
    description: ''
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [assignWorkDialogOpen, setAssignWorkDialogOpen] = useState(false);
  const [selectedTechnician, setSelectedTechnician] = useState<string>('');
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date());

  const queryClient = useQueryClient();

  // Mock data for work orders
  const { data: workOrders, isLoading: workOrdersLoading } = useQuery(
    'workOrders',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return [
        {
          work_order_id: 'WO-2024-001',
          asset_id: 'UNIT_001',
          asset_name: 'Distillation Column T-101',
          title: 'Quarterly Inspection and Calibration',
          description: 'Perform quarterly inspection of temperature sensors and calibrate control systems',
          priority: 'High',
          status: 'In Progress',
          maintenance_type: 'Preventive',
          scheduled_date: new Date(Date.now() + 2 * 24 * 3600000).toISOString(),
          estimated_duration: 4,
          assigned_technician: 'John Smith',
          parts_required: [
            { part_name: 'Temperature Sensor', quantity: 2, cost: 150 },
            { part_name: 'Calibration Kit', quantity: 1, cost: 75 }
          ],
          completion_percentage: 65,
          created_at: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 1 * 3600000).toISOString()
        },
        {
          work_order_id: 'WO-2024-002',
          asset_id: 'UNIT_002',
          asset_name: 'Heat Exchanger E-101',
          title: 'Tube Bundle Cleaning',
          description: 'Clean heat exchanger tube bundle and inspect for corrosion',
          priority: 'Medium',
          status: 'Scheduled',
          maintenance_type: 'Preventive',
          scheduled_date: new Date(Date.now() + 7 * 24 * 3600000).toISOString(),
          estimated_duration: 6,
          assigned_technician: 'Mike Johnson',
          parts_required: [
            { part_name: 'Cleaning Chemicals', quantity: 1, cost: 200 },
            { part_name: 'Gasket Set', quantity: 1, cost: 120 }
          ],
          completion_percentage: 0,
          created_at: new Date(Date.now() - 3 * 24 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 2 * 24 * 3600000).toISOString()
        },
        {
          work_order_id: 'WO-2024-003',
          asset_id: 'UNIT_003',
          asset_name: 'Reactor R-201',
          title: 'Emergency Valve Replacement',
          description: 'Replace faulty emergency shut-off valve - Critical safety issue',
          priority: 'Critical',
          status: 'Overdue',
          maintenance_type: 'Corrective',
          scheduled_date: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
          estimated_duration: 8,
          assigned_technician: 'Sarah Wilson',
          parts_required: [
            { part_name: 'Emergency Valve', quantity: 1, cost: 850 },
            { part_name: 'Valve Actuator', quantity: 1, cost: 450 }
          ],
          completion_percentage: 0,
          created_at: new Date(Date.now() - 4 * 24 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 1 * 24 * 3600000).toISOString()
        }
      ];
    },
    { refetchInterval: 30000 }
  );

  // Mock data for maintenance schedules
  const { data: maintenanceSchedules, isLoading: schedulesLoading } = useQuery(
    'maintenanceSchedules',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 800));
      return [
        {
          schedule_id: 'MS-001',
          asset_id: 'UNIT_001',
          asset_name: 'Distillation Column T-101',
          maintenance_type: 'Preventive',
          frequency: 'Monthly',
          frequency_value: 1,
          next_due_date: new Date(Date.now() + 5 * 24 * 3600000).toISOString(),
          last_completed: new Date(Date.now() - 25 * 24 * 3600000).toISOString(),
          estimated_duration: 4,
          assigned_team: 'Process Team A',
          enabled: true
        },
        {
          schedule_id: 'MS-002',
          asset_id: 'UNIT_002',
          asset_name: 'Heat Exchanger E-101',
          maintenance_type: 'Preventive',
          frequency: 'Quarterly',
          frequency_value: 3,
          next_due_date: new Date(Date.now() + 15 * 24 * 3600000).toISOString(),
          last_completed: new Date(Date.now() - 75 * 24 * 3600000).toISOString(),
          estimated_duration: 6,
          assigned_team: 'Heat Transfer Team',
          enabled: true
        },
        {
          schedule_id: 'MS-003',
          asset_id: 'UNIT_003',
          asset_name: 'Reactor R-201',
          maintenance_type: 'Condition-based',
          frequency: 'As Needed',
          frequency_value: 0,
          next_due_date: new Date(Date.now() + 30 * 24 * 3600000).toISOString(),
          last_completed: new Date(Date.now() - 45 * 24 * 3600000).toISOString(),
          estimated_duration: 8,
          assigned_team: 'Reaction Team',
          enabled: true
        }
      ];
    }
  );

  // Mock maintenance statistics
  const { data: maintenanceStats, isLoading: statsLoading } = useQuery(
    'maintenanceStats',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 600));
      return {
        total_work_orders: 45,
        overdue_work_orders: 3,
        in_progress_work_orders: 8,
        completed_this_month: 12,
        scheduled_next_week: 7,
        total_cost_this_month: 15750,
        average_completion_time: 5.2,
        equipment_availability: 94.8,
        technician_utilization: 87.3,
        upcoming_due: [
          {
            asset_name: 'Distillation Column T-101',
            maintenance_type: 'Calibration',
            due_date: new Date(Date.now() + 2 * 24 * 3600000).toISOString(),
            priority: 'High'
          },
          {
            asset_name: 'Primary Clarifier PC-201',
            maintenance_type: 'Filter Replacement',
            due_date: new Date(Date.now() + 5 * 24 * 3600000).toISOString(),
            priority: 'Medium'
          }
        ]
      };
    },
    { refetchInterval: 60000 }
  );

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'error';
      case 'High': return 'warning';
      case 'Medium': return 'info';
      case 'Low': return 'success';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'success';
      case 'In Progress': return 'info';
      case 'Scheduled': return 'primary';
      case 'Overdue': return 'error';
      case 'On Hold': return 'warning';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Completed': return <CheckCircleIcon />;
      case 'In Progress': return <BuildIcon />;
      case 'Scheduled': return <ScheduleIcon />;
      case 'Overdue': return <WarningIcon />;
      case 'On Hold': return <PendingIcon />;
      default: return <AssignmentIcon />;
    }
  };

  const handleCreateWorkOrder = () => {
    // Mock create work order
    setSnackbar({ open: true, message: 'Work order created successfully', severity: 'success' });
    setOpenWorkOrderDialog(false);
    setWorkOrderFormData({
      asset_id: '',
      title: '',
      description: '',
      priority: 'Medium',
      maintenance_type: 'Preventive',
      scheduled_date: new Date().toISOString(),
      estimated_duration: 2,
      assigned_technician: ''
    });
    queryClient.invalidateQueries('workOrders');
  };

  const handleWorkOrderAction = (workOrderId: string, action: string) => {
    setSnackbar({ 
      open: true, 
      message: `Work order ${workOrderId} ${action}`, 
      severity: 'success' 
    });
    queryClient.invalidateQueries('workOrders');
  };

  const handleRefresh = () => {
    setLastRefreshTime(new Date());
    queryClient.invalidateQueries(['workOrders', 'maintenanceSchedules', 'maintenanceStats']);
    setSnackbar({ open: true, message: 'Maintenance data refreshed successfully', severity: 'success' });
  };

  const handlePrintSchedule = () => {
    const printContent = maintenanceSchedules?.map(schedule => 
      `${schedule.asset_name} - ${schedule.maintenance_type} - Next Due: ${format(new Date(schedule.next_due_date), 'MMM dd, yyyy')}`
    ).join('\n');
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head><title>Maintenance Schedule</title></head>
          <body>
            <h1>Maintenance Schedule</h1>
            <p>Generated: ${new Date().toLocaleString()}</p>
            <pre>${printContent}</pre>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
    setSnackbar({ open: true, message: 'Schedule sent to printer', severity: 'success' });
  };

  const handleAssignWork = (technician: string) => {
    setSelectedTechnician(technician);
    setAssignWorkDialogOpen(true);
  };

  const handleEditSchedule = (schedule: MaintenanceSchedule) => {
    setSelectedSchedule(schedule);
    setScheduleFormData({
      asset_id: schedule.asset_id,
      maintenance_type: schedule.maintenance_type,
      frequency: schedule.frequency,
      frequency_value: schedule.frequency_value,
      estimated_duration: schedule.estimated_duration,
      assigned_team: schedule.assigned_team,
      enabled: schedule.enabled,
      description: schedule.description || ''
    });
    setOpenScheduleDialog(true);
  };

  const handleCreateWorkOrderFromSchedule = (schedule: MaintenanceSchedule) => {
    setWorkOrderFormData({
      asset_id: schedule.asset_id,
      title: `${schedule.maintenance_type} - ${schedule.asset_name}`,
      description: `Scheduled maintenance: ${schedule.description || schedule.maintenance_type}`,
      priority: 'Medium',
      maintenance_type: schedule.maintenance_type,
      scheduled_date: schedule.next_due_date,
      estimated_duration: schedule.estimated_duration,
      assigned_technician: schedule.assigned_team
    });
    setOpenWorkOrderDialog(true);
  };;

  const handleAssignWorkConfirm = () => {
    setSnackbar({ 
      open: true, 
      message: `Work assigned to ${selectedTechnician}`, 
      severity: 'success' 
    });
    setAssignWorkDialogOpen(false);
    setSelectedTechnician('');
    queryClient.invalidateQueries('workOrders');
  };

  const handleUpdateSchedule = () => {
    setSnackbar({ 
      open: true, 
      message: `Maintenance schedule updated successfully`, 
      severity: 'success' 
    });
    setOpenScheduleDialog(false);
    setSelectedSchedule(null);
    setScheduleFormData({
      asset_id: '',
      maintenance_type: 'Preventive',
      frequency: 'Monthly',
      frequency_value: 1,
      estimated_duration: 2,
      assigned_team: '',
      enabled: true,
      description: ''
    });
    queryClient.invalidateQueries('maintenanceSchedules');
  };

  const calculateDaysUntilDue = (dueDateStr: string) => {
    const dueDate = new Date(dueDateStr);
    const today = new Date();
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const overdueWorkOrders = workOrders?.filter(wo => wo.status === 'Overdue') || [];
  const inProgressWorkOrders = workOrders?.filter(wo => wo.status === 'In Progress') || [];
  const scheduledWorkOrders = workOrders?.filter(wo => wo.status === 'Scheduled') || [];

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Maintenance Management</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRefresh}>
            Refresh
          </Button>
          <Button variant="outlined" startIcon={<PrintIcon />} onClick={handlePrintSchedule}>
            Print Schedule
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenWorkOrderDialog(true)}>
            Create Work Order
          </Button>
        </Box>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Badge badgeContent={overdueWorkOrders.length} color="error">
                  <WarningIcon sx={{ fontSize: 40, color: 'error.main', mr: 2 }} />
                </Badge>
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Overdue
                  </Typography>
                  <Typography variant="h4">
                    {overdueWorkOrders.length}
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
                <BuildIcon sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    In Progress
                  </Typography>
                  <Typography variant="h4">
                    {inProgressWorkOrders.length}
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
                <ScheduleIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Scheduled
                  </Typography>
                  <Typography variant="h4">
                    {scheduledWorkOrders.length}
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
                <TrendingUpIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Availability
                  </Typography>
                  <Typography variant="h4">
                    {maintenanceStats?.equipment_availability.toFixed(1)}%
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
            <Tab label="Work Orders" icon={<AssignmentIcon />} />
            <Tab label="Schedule" icon={<CalendarIcon />} />
            <Tab label="Technicians" icon={<PersonIcon />} />
            <Tab label="Inventory" icon={<InventoryIcon />} />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          {workOrdersLoading ? (
            <LinearProgress />
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Work Order</TableCell>
                    <TableCell>Asset</TableCell>
                    <TableCell>Title</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Technician</TableCell>
                    <TableCell>Due Date</TableCell>
                    <TableCell>Progress</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {workOrders?.map((workOrder) => (
                    <TableRow key={workOrder.work_order_id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {workOrder.work_order_id}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Typography variant="body2">
                            {workOrder.asset_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {workOrder.asset_id}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {workOrder.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {workOrder.maintenance_type}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={workOrder.priority}
                          color={getPriorityColor(workOrder.priority) as any}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {getStatusIcon(workOrder.status)}
                          <Chip 
                            label={workOrder.status}
                            color={getStatusColor(workOrder.status) as any}
                            size="small"
                          />
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>
                            {workOrder.assigned_technician.split(' ').map(n => n[0]).join('')}
                          </Avatar>
                          <Typography variant="body2">
                            {workOrder.assigned_technician}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {format(new Date(workOrder.scheduled_date), 'MMM dd, yyyy')}
                        </Typography>
                        <Typography variant="caption" color={
                          calculateDaysUntilDue(workOrder.scheduled_date) < 0 ? 'error.main' : 
                          calculateDaysUntilDue(workOrder.scheduled_date) <= 2 ? 'warning.main' : 
                          'text.secondary'
                        }>
                          {calculateDaysUntilDue(workOrder.scheduled_date) < 0 ? 
                            `${Math.abs(calculateDaysUntilDue(workOrder.scheduled_date))} days overdue` :
                            calculateDaysUntilDue(workOrder.scheduled_date) === 0 ? 'Due today' :
                            `${calculateDaysUntilDue(workOrder.scheduled_date)} days left`
                          }
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinearProgress 
                            variant="determinate" 
                            value={workOrder.completion_percentage}
                            sx={{ width: 60, height: 6 }}
                          />
                          <Typography variant="caption">
                            {workOrder.completion_percentage}%
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          {workOrder.status === 'Scheduled' && (
                            <Button 
                              size="small" 
                              variant="contained" 
                              startIcon={<PlayIcon />}
                              onClick={() => handleWorkOrderAction(workOrder.work_order_id, 'started')}
                            >
                              Start
                            </Button>
                          )}
                          {workOrder.status === 'In Progress' && (
                            <Button 
                              size="small" 
                              variant="contained" 
                              color="success"
                              startIcon={<CheckCircleIcon />}
                              onClick={() => handleWorkOrderAction(workOrder.work_order_id, 'completed')}
                            >
                              Complete
                            </Button>
                          )}
                          <IconButton size="small" onClick={() => setSelectedWorkOrder(workOrder)}>
                            <EditIcon />
                          </IconButton>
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
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6">
                      Maintenance Schedule
                    </Typography>
                    <Button 
                      variant="contained" 
                      startIcon={<AddIcon />}
                      onClick={() => {
                        setSelectedSchedule(null);
                        setScheduleFormData({
                          asset_id: '',
                          maintenance_type: 'Preventive',
                          frequency: 'Monthly',
                          frequency_value: 1,
                          estimated_duration: 2,
                          assigned_team: '',
                          enabled: true,
                          description: ''
                        });
                        setOpenScheduleDialog(true);
                      }}
                    >
                      Create Schedule
                    </Button>
                  </Box>
                  {schedulesLoading ? (
                    <LinearProgress />
                  ) : (
                    <List>
                      {maintenanceSchedules?.map((schedule, index) => (
                        <Accordion key={schedule.schedule_id}>
                          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                              <Box sx={{ flexGrow: 1 }}>
                                <Typography variant="body1" fontWeight="bold">
                                  {schedule.asset_name}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {schedule.maintenance_type} • {schedule.frequency}
                                </Typography>
                              </Box>
                              <Box sx={{ textAlign: 'right', mr: 2 }}>
                                <Typography variant="body2">
                                  Next Due: {format(new Date(schedule.next_due_date), 'MMM dd')}
                                </Typography>
                                <Typography variant="caption" color={
                                  calculateDaysUntilDue(schedule.next_due_date) <= 7 ? 'warning.main' : 'text.secondary'
                                }>
                                  {calculateDaysUntilDue(schedule.next_due_date)} days
                                </Typography>
                              </Box>
                            </Box>
                          </AccordionSummary>
                          <AccordionDetails>
                            <Grid container spacing={2}>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="body2" color="text.secondary">
                                  Frequency: {schedule.frequency} ({schedule.frequency_value} {schedule.frequency === 'Monthly' ? 'month(s)' : 'quarter(s)'})
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Duration: {schedule.estimated_duration} hours
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Team: {schedule.assigned_team}
                                </Typography>
                              </Grid>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="body2" color="text.secondary">
                                  Last Completed: {formatDistanceToNow(new Date(schedule.last_completed), { addSuffix: true })}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Status: {schedule.enabled ? 'Active' : 'Disabled'}
                                </Typography>
                              </Grid>
                            </Grid>
                            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                              <Button 
                                size="small" 
                                variant="outlined" 
                                startIcon={<EditIcon />}
                                onClick={() => handleEditSchedule(schedule)}
                              >
                                Edit Schedule
                              </Button>
                              <Button 
                                size="small" 
                                variant="contained" 
                                startIcon={<AddIcon />}
                                onClick={() => handleCreateWorkOrderFromSchedule(schedule)}
                              >
                                Create Work Order
                              </Button>
                            </Box>
                          </AccordionDetails>
                        </Accordion>
                      ))}
                    </List>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Upcoming Due
                  </Typography>
                  <List>
                    {maintenanceStats?.upcoming_due.map((item, index) => (
                      <ListItem key={index}>
                        <ListItemIcon>
                          <WarningIcon color={item.priority === 'High' ? 'error' : 'warning'} />
                        </ListItemIcon>
                        <ListItemText
                          primary={item.asset_name}
                          secondary={
                            <Box>
                              <Typography variant="body2">
                                {item.maintenance_type}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Due: {format(new Date(item.due_date), 'MMM dd, yyyy')}
                              </Typography>
                            </Box>
                          }
                        />
                        <Chip 
                          label={item.priority}
                          color={item.priority === 'High' ? 'error' : 'warning'}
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

        <TabPanel value={tabValue} index={2}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Technician Workload
                  </Typography>
                  <List>
                    {['John Smith', 'Mike Johnson', 'Sarah Wilson', 'David Brown'].map((technician, index) => {
                      const workload = Math.floor(Math.random() * 100) + 50;
                      const activeOrders = Math.floor(Math.random() * 5) + 1;
                      
                      return (
                        <ListItem key={index}>
                          <ListItemAvatar>
                            <Avatar>
                              {technician.split(' ').map(n => n[0]).join('')}
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            primary={technician}
                            secondary={
                              <Box>
                                <Typography variant="body2">
                                  {activeOrders} active work orders
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                                  <LinearProgress 
                                    variant="determinate" 
                                    value={workload}
                                    sx={{ width: 100, height: 6 }}
                                    color={workload > 90 ? 'error' : workload > 70 ? 'warning' : 'primary'}
                                  />
                                  <Typography variant="caption">
                                    {workload}% utilized
                                  </Typography>
                                </Box>
                              </Box>
                            }
                          />
                          <Button size="small" variant="outlined" onClick={() => handleAssignWork(technician)}>
                            Assign Work
                          </Button>
                        </ListItem>
                      );
                    })}
                  </List>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Team Performance
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Average Completion Time
                    </Typography>
                    <Typography variant="h5">
                      {maintenanceStats?.average_completion_time.toFixed(1)} hours
                    </Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Team Utilization
                    </Typography>
                    <Typography variant="h5">
                      {maintenanceStats?.technician_utilization.toFixed(1)}%
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Completed This Month
                    </Typography>
                    <Typography variant="h5">
                      {maintenanceStats?.completed_this_month}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Typography variant="h6" gutterBottom>
            Parts Inventory & Cost Tracking
          </Typography>
          <Typography color="text.secondary">
            Parts inventory management, cost tracking, and procurement workflows will be implemented here.
          </Typography>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="primary">
                    ${maintenanceStats?.total_cost_this_month.toLocaleString()}
                  </Typography>
                  <Typography variant="body2">Cost This Month</Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="success.main">156</Typography>
                  <Typography variant="body2">Parts In Stock</Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="warning.main">12</Typography>
                  <Typography variant="body2">Low Stock Items</Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="info.main">8</Typography>
                  <Typography variant="body2">Pending Orders</Typography>
                </Paper>
              </Grid>
            </Grid>
          </Box>
        </TabPanel>
      </Paper>

      {/* Create Work Order Dialog */}
      <Dialog open={openWorkOrderDialog} onClose={() => setOpenWorkOrderDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Work Order</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Asset</InputLabel>
                <Select
                  value={workOrderFormData.asset_id}
                  label="Asset"
                  onChange={(e) => setWorkOrderFormData({ ...workOrderFormData, asset_id: e.target.value })}
                >
                  <MenuItem value="UNIT_001">Distillation Column T-101</MenuItem>
                  <MenuItem value="UNIT_002">Heat Exchanger E-101</MenuItem>
                  <MenuItem value="UNIT_003">Reactor R-201</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Priority</InputLabel>
                <Select
                  value={workOrderFormData.priority}
                  label="Priority"
                  onChange={(e) => setWorkOrderFormData({ ...workOrderFormData, priority: e.target.value })}
                >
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
                label="Work Order Title"
                value={workOrderFormData.title}
                onChange={(e) => setWorkOrderFormData({ ...workOrderFormData, title: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                value={workOrderFormData.description}
                onChange={(e) => setWorkOrderFormData({ ...workOrderFormData, description: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Maintenance Type</InputLabel>
                <Select
                  value={workOrderFormData.maintenance_type}
                  label="Maintenance Type"
                  onChange={(e) => setWorkOrderFormData({ ...workOrderFormData, maintenance_type: e.target.value })}
                >
                  <MenuItem value="Preventive">Preventive</MenuItem>
                  <MenuItem value="Corrective">Corrective</MenuItem>
                  <MenuItem value="Predictive">Predictive</MenuItem>
                  <MenuItem value="Emergency">Emergency</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Assigned Technician"
                value={workOrderFormData.assigned_technician}
                onChange={(e) => setWorkOrderFormData({ ...workOrderFormData, assigned_technician: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenWorkOrderDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateWorkOrder}>
            Create Work Order
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign Work Dialog */}
      <Dialog open={assignWorkDialogOpen} onClose={() => setAssignWorkDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Assign Work to {selectedTechnician}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select a work order to assign to {selectedTechnician}
          </Typography>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Available Work Orders</InputLabel>
            <Select
              value=""
              label="Available Work Orders"
              onChange={() => {}}
            >
              {workOrders?.filter(wo => wo.status === 'Scheduled').map((workOrder) => (
                <MenuItem key={workOrder.work_order_id} value={workOrder.work_order_id}>
                  {workOrder.work_order_id} - {workOrder.title}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Notes"
            multiline
            rows={3}
            sx={{ mt: 2 }}
            placeholder="Add any special instructions or notes..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignWorkDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAssignWorkConfirm}>
            Assign Work
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Schedule Dialog */}
      <Dialog open={openScheduleDialog} onClose={() => setOpenScheduleDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedSchedule ? 'Edit Maintenance Schedule' : 'Create Maintenance Schedule'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Asset</InputLabel>
                <Select
                  value={scheduleFormData.asset_id}
                  label="Asset"
                  onChange={(e) => setScheduleFormData({ ...scheduleFormData, asset_id: e.target.value })}
                  disabled={!!selectedSchedule}
                >
                  <MenuItem value="UNIT_001">Distillation Column T-101</MenuItem>
                  <MenuItem value="UNIT_002">Heat Exchanger E-101</MenuItem>
                  <MenuItem value="UNIT_003">Reactor R-201</MenuItem>
                  <MenuItem value="UNIT_004">Pump P-101</MenuItem>
                  <MenuItem value="UNIT_005">Compressor C-201</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Maintenance Type</InputLabel>
                <Select
                  value={scheduleFormData.maintenance_type}
                  label="Maintenance Type"
                  onChange={(e) => setScheduleFormData({ ...scheduleFormData, maintenance_type: e.target.value })}
                >
                  <MenuItem value="Preventive">Preventive</MenuItem>
                  <MenuItem value="Predictive">Predictive</MenuItem>
                  <MenuItem value="Routine">Routine</MenuItem>
                  <MenuItem value="Calibration">Calibration</MenuItem>
                  <MenuItem value="Inspection">Inspection</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Frequency</InputLabel>
                <Select
                  value={scheduleFormData.frequency}
                  label="Frequency"
                  onChange={(e) => setScheduleFormData({ ...scheduleFormData, frequency: e.target.value })}
                >
                  <MenuItem value="Weekly">Weekly</MenuItem>
                  <MenuItem value="Monthly">Monthly</MenuItem>
                  <MenuItem value="Quarterly">Quarterly</MenuItem>
                  <MenuItem value="Semi-Annual">Semi-Annual</MenuItem>
                  <MenuItem value="Annual">Annual</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Frequency Value"
                type="number"
                value={scheduleFormData.frequency_value}
                onChange={(e) => setScheduleFormData({ ...scheduleFormData, frequency_value: parseInt(e.target.value) || 1 })}
                helperText="How many periods between maintenance"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Estimated Duration (hours)"
                type="number"
                value={scheduleFormData.estimated_duration}
                onChange={(e) => setScheduleFormData({ ...scheduleFormData, estimated_duration: parseInt(e.target.value) || 1 })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Assigned Team"
                value={scheduleFormData.assigned_team}
                onChange={(e) => setScheduleFormData({ ...scheduleFormData, assigned_team: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                value={scheduleFormData.description}
                onChange={(e) => setScheduleFormData({ ...scheduleFormData, description: e.target.value })}
                placeholder="Describe the maintenance tasks to be performed..."
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl component="fieldset">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography>Schedule Status:</Typography>
                  <Chip
                    label={scheduleFormData.enabled ? 'Active' : 'Disabled'}
                    color={scheduleFormData.enabled ? 'success' : 'default'}
                    onClick={() => setScheduleFormData({ ...scheduleFormData, enabled: !scheduleFormData.enabled })}
                    sx={{ cursor: 'pointer' }}
                  />
                </Box>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenScheduleDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateSchedule}>
            {selectedSchedule ? 'Update Schedule' : 'Create Schedule'}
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

export default Maintenance;