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
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Switch,
  FormControlLabel
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Settings as SettingsIcon,
  Timeline as TimelineIcon,
  Storage as StorageIcon,
  Speed as SpeedIcon,
  Group as GroupIcon,
  Visibility as ViewIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Info as InfoIcon,
  Warning as WarningIcon,
  Error as ErrorIcon
} from '@mui/icons-material';

interface KafkaTopic {
  name: string;
  partitions: number;
  replicationFactor: number;
  retentionMs: number;
  cleanupPolicy: string;
  messageCount: number;
  totalSize: string;
  avgMessageSize: number;
  producerRate: number;
  consumerLag: number;
  status: 'active' | 'idle' | 'error';
}

interface KafkaConsumerGroup {
  groupId: string;
  state: string;
  members: number;
  topics: string[];
  totalLag: number;
  coordinator: string;
}

interface KafkaMessage {
  partition: number;
  offset: number;
  timestamp: string;
  key: string;
  value: any;
  headers: Record<string, string>;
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
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const KafkaTopicManager: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [topics, setTopics] = useState<KafkaTopic[]>([]);
  const [consumerGroups, setConsumerGroups] = useState<KafkaConsumerGroup[]>([]);
  const [messages, setMessages] = useState<KafkaMessage[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [createTopicOpen, setCreateTopicOpen] = useState(false);
  const [messageViewerOpen, setMessageViewerOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [topicToDelete, setTopicToDelete] = useState<string>('');
  const [topicSettingsOpen, setTopicSettingsOpen] = useState(false);
  const [topicToEdit, setTopicToEdit] = useState<KafkaTopic | null>(null);
  const [newTopicForm, setNewTopicForm] = useState({
    name: '',
    partitions: 3,
    replicationFactor: 1,
    retentionMs: 604800000,
    cleanupPolicy: 'delete'
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'info' });
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Mock Kafka data with oil & gas specific topics
  const mockTopics: KafkaTopic[] = [
    {
      name: 'sensor-data',
      partitions: 6,
      replicationFactor: 1,
      retentionMs: 604800000, // 7 days
      cleanupPolicy: 'delete',
      messageCount: 124750,
      totalSize: '2.3 GB',
      avgMessageSize: 342,
      producerRate: 1247.5,
      consumerLag: 23,
      status: 'active'
    },
    {
      name: 'alerts',
      partitions: 3,
      replicationFactor: 1,
      retentionMs: 86400000, // 1 day
      cleanupPolicy: 'delete',
      messageCount: 8943,
      totalSize: '45.2 MB',
      avgMessageSize: 156,
      producerRate: 12.3,
      consumerLag: 0,
      status: 'active'
    },
    {
      name: 'emissions-data',
      partitions: 4,
      replicationFactor: 1,
      retentionMs: 2592000000, // 30 days
      cleanupPolicy: 'delete',
      messageCount: 65432,
      totalSize: '854 MB',
      avgMessageSize: 428,
      producerRate: 234.7,
      consumerLag: 156,
      status: 'active'
    },
    {
      name: 'maintenance-updates',
      partitions: 2,
      replicationFactor: 1,
      retentionMs: 604800000, // 7 days
      cleanupPolicy: 'delete',
      messageCount: 1847,
      totalSize: '12.4 MB',
      avgMessageSize: 892,
      producerRate: 5.2,
      consumerLag: 2,
      status: 'idle'
    },
    {
      name: 'production-metrics',
      partitions: 8,
      replicationFactor: 1,
      retentionMs: 1209600000, // 14 days
      cleanupPolicy: 'delete',
      messageCount: 298471,
      totalSize: '4.7 GB',
      avgMessageSize: 624,
      producerRate: 2847.3,
      consumerLag: 1247,
      status: 'active'
    }
  ];

  const mockConsumerGroups: KafkaConsumerGroup[] = [
    {
      groupId: 'digital-twin-analytics',
      state: 'Stable',
      members: 3,
      topics: ['sensor-data', 'emissions-data', 'production-metrics'],
      totalLag: 1426,
      coordinator: 'kafka:29092'
    },
    {
      groupId: 'alert-processing',
      state: 'Stable',
      members: 2,
      topics: ['alerts', 'maintenance-updates'],
      totalLag: 2,
      coordinator: 'kafka:29092'
    },
    {
      groupId: 'data-archival',
      state: 'Empty',
      members: 0,
      topics: ['sensor-data', 'production-metrics'],
      totalLag: 0,
      coordinator: 'kafka:29092'
    }
  ];

  const mockMessages: KafkaMessage[] = [
    {
      partition: 0,
      offset: 124750,
      timestamp: new Date().toISOString(),
      key: 'UNIT_001',
      value: {
        asset_id: 'UNIT_001',
        sensor_type: 'temperature',
        value: 87.3,
        unit: '°C',
        timestamp: new Date().toISOString(),
        quality: 'good'
      },
      headers: { source: 'nifi', service: 'data-ingestion' }
    },
    {
      partition: 1,
      offset: 124749,
      timestamp: new Date(Date.now() - 5000).toISOString(),
      key: 'UNIT_002',
      value: {
        asset_id: 'UNIT_002',
        sensor_type: 'pressure',
        value: 45.7,
        unit: 'bar',
        timestamp: new Date(Date.now() - 5000).toISOString(),
        quality: 'good'
      },
      headers: { source: 'nifi', service: 'data-ingestion' }
    },
    {
      partition: 0,
      offset: 124748,
      timestamp: new Date(Date.now() - 10000).toISOString(),
      key: 'UNIT_001',
      value: {
        asset_id: 'UNIT_001',
        sensor_type: 'flow_rate',
        value: 124.8,
        unit: 'L/min',
        timestamp: new Date(Date.now() - 10000).toISOString(),
        quality: 'good'
      },
      headers: { source: 'nifi', service: 'data-ingestion' }
    }
  ];

  useEffect(() => {
    setTopics(mockTopics);
    setConsumerGroups(mockConsumerGroups);
    setMessages(mockMessages);
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        handleRefresh(false);
      }, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const getTopicStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'idle': return 'warning';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const getTopicStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <PlayIcon color="success" />;
      case 'idle': return <PauseIcon color="warning" />;
      case 'error': return <ErrorIcon color="error" />;
      default: return <InfoIcon />;
    }
  };

  const formatRetention = (retentionMs: number) => {
    const days = Math.floor(retentionMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((retentionMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return `${days}d ${hours}h`;
  };

  const getLagSeverity = (lag: number) => {
    if (lag > 1000) return 'error';
    if (lag > 100) return 'warning';
    return 'success';
  };

  const handleRefresh = async (showNotification = true) => {
    setRefreshing(true);
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Update mock data with realistic changes
    setTopics(prev => prev.map(topic => ({
      ...topic,
      messageCount: topic.messageCount + Math.floor(Math.random() * topic.producerRate * 30), // 30 seconds worth
      consumerLag: Math.max(0, topic.consumerLag + Math.floor(Math.random() * 20) - 10),
      producerRate: topic.producerRate * (0.9 + Math.random() * 0.2) // ±10% variation
    })));

    setConsumerGroups(prev => prev.map(group => ({
      ...group,
      totalLag: Math.max(0, group.totalLag + Math.floor(Math.random() * 20) - 10)
    })));
    
    setRefreshing(false);
    if (showNotification) {
      setSnackbar({ open: true, message: 'Kafka data refreshed', severity: 'info' });
    }
  };

  const handleCreateTopic = async (topicName: string, partitions: number, retentionMs: number) => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const newTopic: KafkaTopic = {
        name: topicName,
        partitions,
        replicationFactor: 1,
        retentionMs,
        cleanupPolicy: 'delete',
        messageCount: 0,
        totalSize: '0 B',
        avgMessageSize: 0,
        producerRate: 0,
        consumerLag: 0,
        status: 'idle'
      };
      
      setTopics(prev => [...prev, newTopic]);
      setSnackbar({ open: true, message: `Topic '${topicName}' created successfully`, severity: 'success' });
      setCreateTopicOpen(false);
    } catch (error) {
      setSnackbar({ open: true, message: 'Failed to create topic', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTopic = async (topicName: string) => {
    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      setTopics(prev => prev.filter(t => t.name !== topicName));
      setSnackbar({ open: true, message: `Topic '${topicName}' deleted successfully`, severity: 'success' });
    } catch (error) {
      setSnackbar({ open: true, message: 'Failed to delete topic', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleViewMessages = (topicName: string) => {
    setSelectedTopic(topicName);
    setMessageViewerOpen(true);
  };

  const handleCreateTopicSubmit = () => {
    if (!newTopicForm.name.trim()) {
      setSnackbar({ open: true, message: 'Topic name is required', severity: 'error' });
      return;
    }
    
    handleCreateTopic(newTopicForm.name, newTopicForm.partitions, newTopicForm.retentionMs);
    setNewTopicForm({
      name: '',
      partitions: 3,
      replicationFactor: 1,
      retentionMs: 604800000,
      cleanupPolicy: 'delete'
    });
  };

  const handleDeleteConfirm = (topicName: string) => {
    setTopicToDelete(topicName);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteExecute = () => {
    if (topicToDelete) {
      handleDeleteTopic(topicToDelete);
      setDeleteConfirmOpen(false);
      setTopicToDelete('');
    }
  };

  const handleOpenTopicSettings = (topic: KafkaTopic) => {
    setTopicToEdit(topic);
    setTopicSettingsOpen(true);
  };

  const handleSaveTopicSettings = () => {
    if (!topicToEdit) return;
    
    setSnackbar({ 
      open: true, 
      message: `Settings updated for topic "${topicToEdit.name}"`, 
      severity: 'success' 
    });
    setTopicSettingsOpen(false);
    setTopicToEdit(null);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Kafka Topic Management</Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <FormControlLabel
            control={
              <Switch 
                checked={autoRefresh} 
                onChange={(e) => setAutoRefresh(e.target.checked)}
                size="small"
              />
            }
            label="Auto Refresh"
          />
          <Button 
            variant="outlined" 
            startIcon={refreshing ? <CircularProgress size={20} /> : <RefreshIcon />}
            onClick={() => handleRefresh()}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateTopicOpen(true)}>
            Create Topic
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
                    Total Topics
                  </Typography>
                  <Typography variant="h4">
                    {topics.length}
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
                <TimelineIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Total Messages
                  </Typography>
                  <Typography variant="h4">
                    {topics.reduce((sum, t) => sum + t.messageCount, 0).toLocaleString()}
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
                <SpeedIcon sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Avg Producer Rate
                  </Typography>
                  <Typography variant="h4">
                    {Math.round(topics.reduce((sum, t) => sum + t.producerRate, 0) / topics.length).toLocaleString()}/s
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
                <GroupIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Consumer Groups
                  </Typography>
                  <Typography variant="h4">
                    {consumerGroups.length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ width: '100%' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
            <Tab label="Topics" icon={<StorageIcon />} />
            <Tab label="Consumer Groups" icon={<GroupIcon />} />
            <Tab label="Message Monitor" icon={<TimelineIcon />} />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Topic Name</TableCell>
                  <TableCell>Partitions</TableCell>
                  <TableCell>Messages</TableCell>
                  <TableCell>Size</TableCell>
                  <TableCell>Producer Rate</TableCell>
                  <TableCell>Consumer Lag</TableCell>
                  <TableCell>Retention</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {topics.map((topic) => (
                  <TableRow key={topic.name} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getTopicStatusIcon(topic.status)}
                        <Typography variant="body2" fontWeight="bold">
                          {topic.name}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>{topic.partitions}</TableCell>
                    <TableCell>{topic.messageCount.toLocaleString()}</TableCell>
                    <TableCell>{topic.totalSize}</TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {topic.producerRate.toFixed(1)}/s
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" color={getLagSeverity(topic.consumerLag)}>
                          {topic.consumerLag.toLocaleString()}
                        </Typography>
                        {topic.consumerLag > 100 && (
                          <WarningIcon color="warning" fontSize="small" />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {formatRetention(topic.retentionMs)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={topic.status.toUpperCase()}
                        color={getTopicStatusColor(topic.status) as any}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <Tooltip title="View Messages">
                          <IconButton 
                            size="small"
                            onClick={() => handleViewMessages(topic.name)}
                          >
                            <ViewIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Configure">
                          <IconButton 
                            size="small"
                            onClick={() => handleOpenTopicSettings(topic)}
                          >
                            <SettingsIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton 
                            size="small"
                            onClick={() => handleDeleteConfirm(topic.name)}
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
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <List>
            {consumerGroups.map((group, index) => (
              <React.Fragment key={group.groupId}>
                <ListItem>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Typography variant="h6">{group.groupId}</Typography>
                        <Chip 
                          label={group.state} 
                          color={group.state === 'Stable' ? 'success' : 'warning'}
                          size="small"
                        />
                      </Box>
                    }
                    secondary={
                      <Box sx={{ mt: 1 }}>
                        <Typography variant="body2" color="text.secondary">
                          Members: {group.members} | Topics: {group.topics.join(', ')}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Coordinator: {group.coordinator}
                        </Typography>
                      </Box>
                    }
                  />
                  <ListItemSecondaryAction>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="h6" color={getLagSeverity(group.totalLag)}>
                        {group.totalLag.toLocaleString()}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Total Lag
                      </Typography>
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>
                {index < consumerGroups.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Box sx={{ mb: 2 }}>
            <FormControl sx={{ minWidth: 200 }}>
              <InputLabel>Select Topic</InputLabel>
              <Select
                value={selectedTopic}
                label="Select Topic"
                onChange={(e) => setSelectedTopic(e.target.value)}
              >
                {topics.map((topic) => (
                  <MenuItem key={topic.name} value={topic.name}>
                    {topic.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          
          {selectedTopic && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Showing recent messages from topic: <strong>{selectedTopic}</strong>
            </Alert>
          )}

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Partition</TableCell>
                  <TableCell>Offset</TableCell>
                  <TableCell>Timestamp</TableCell>
                  <TableCell>Key</TableCell>
                  <TableCell>Value Preview</TableCell>
                  <TableCell>Headers</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {messages.map((message, index) => (
                  <TableRow key={index}>
                    <TableCell>{message.partition}</TableCell>
                    <TableCell>{message.offset}</TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={message.key} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Box component="pre" sx={{ fontSize: 11, maxWidth: 300, overflow: 'auto' }}>
                        {JSON.stringify(message.value, null, 1)}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                        {Object.entries(message.headers).map(([key, value]) => (
                          <Chip key={key} label={`${key}:${value}`} size="small" variant="outlined" />
                        ))}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>
      </Paper>

      {/* Create Topic Dialog */}
      <Dialog open={createTopicOpen} onClose={() => setCreateTopicOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Kafka Topic</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Topic Name"
              placeholder="e.g., equipment-alerts"
              value={newTopicForm.name}
              onChange={(e) => setNewTopicForm(prev => ({ ...prev, name: e.target.value }))}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Number of Partitions"
              type="number"
              value={newTopicForm.partitions}
              onChange={(e) => setNewTopicForm(prev => ({ ...prev, partitions: parseInt(e.target.value) || 1 }))}
              sx={{ mb: 2 }}
            />
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Retention Period</InputLabel>
              <Select 
                label="Retention Period" 
                value={newTopicForm.retentionMs}
                onChange={(e) => setNewTopicForm(prev => ({ ...prev, retentionMs: e.target.value as number }))}
              >
                <MenuItem value={3600000}>1 Hour</MenuItem>
                <MenuItem value={86400000}>1 Day</MenuItem>
                <MenuItem value={604800000}>7 Days</MenuItem>
                <MenuItem value={2592000000}>30 Days</MenuItem>
                <MenuItem value={-1}>Forever</MenuItem>
              </Select>
            </FormControl>
            <Alert severity="info">
              New topics will be created with replication factor 1 and cleanup policy 'delete'.
            </Alert>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateTopicOpen(false)}>Cancel</Button>
          <Button 
            variant="contained"
            onClick={handleCreateTopicSubmit}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Create Topic'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Message Viewer Dialog */}
      <Dialog open={messageViewerOpen} onClose={() => setMessageViewerOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Topic Messages: {selectedTopic}
          <Button 
            onClick={() => handleRefresh()}
            startIcon={<RefreshIcon />}
            sx={{ ml: 2 }}
            size="small"
          >
            Refresh
          </Button>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Alert severity="info" sx={{ mb: 2 }}>
              Showing the latest messages from topic "{selectedTopic}". Messages are displayed in real-time as they arrive.
            </Alert>
            
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Partition</TableCell>
                    <TableCell>Offset</TableCell>
                    <TableCell>Timestamp</TableCell>
                    <TableCell>Key</TableCell>
                    <TableCell>Value</TableCell>
                    <TableCell>Headers</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {messages.slice(0, 50).map((message, index) => (
                    <TableRow key={`${message.partition}-${message.offset}-${index}`}>
                      <TableCell>{message.partition}</TableCell>
                      <TableCell>{message.offset}</TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(message.timestamp).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={message.key} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Box 
                          component="pre" 
                          sx={{ 
                            fontSize: 11, 
                            maxWidth: 300, 
                            overflow: 'auto',
                            backgroundColor: 'grey.100',
                            p: 1,
                            borderRadius: 1,
                            maxHeight: 100
                          }}
                        >
                          {JSON.stringify(message.value, null, 2)}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {Object.entries(message.headers).map(([key, value]) => (
                            <Chip key={key} label={`${key}:${value}`} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            
            {messages.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">
                  No messages found in topic "{selectedTopic}"
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMessageViewerOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Topic Settings Dialog */}
      <Dialog open={topicSettingsOpen} onClose={() => setTopicSettingsOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Topic Settings: {topicToEdit?.name}
        </DialogTitle>
        <DialogContent>
          {topicToEdit && (
            <Box sx={{ mt: 2 }}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="h6" gutterBottom>Basic Configuration</Typography>
                  <TextField
                    fullWidth
                    label="Topic Name"
                    value={topicToEdit.name}
                    disabled
                    sx={{ mb: 2 }}
                    helperText="Topic name cannot be changed"
                  />
                  <TextField
                    fullWidth
                    label="Partitions"
                    type="number"
                    value={topicToEdit.partitions}
                    onChange={(e) => setTopicToEdit({
                      ...topicToEdit,
                      partitions: parseInt(e.target.value) || 1
                    })}
                    sx={{ mb: 2 }}
                    helperText="Increasing partitions cannot be undone"
                  />
                  <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel>Cleanup Policy</InputLabel>
                    <Select
                      value={topicToEdit.cleanupPolicy}
                      label="Cleanup Policy"
                      onChange={(e) => setTopicToEdit({
                        ...topicToEdit,
                        cleanupPolicy: e.target.value
                      })}
                    >
                      <MenuItem value="delete">Delete</MenuItem>
                      <MenuItem value="compact">Compact</MenuItem>
                      <MenuItem value="compact,delete">Compact & Delete</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="h6" gutterBottom>Retention Settings</Typography>
                  <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel>Retention Period</InputLabel>
                    <Select
                      value={topicToEdit.retentionMs}
                      label="Retention Period"
                      onChange={(e) => setTopicToEdit({
                        ...topicToEdit,
                        retentionMs: e.target.value as number
                      })}
                    >
                      <MenuItem value={3600000}>1 Hour</MenuItem>
                      <MenuItem value={86400000}>1 Day</MenuItem>
                      <MenuItem value={604800000}>7 Days</MenuItem>
                      <MenuItem value={2592000000}>30 Days</MenuItem>
                      <MenuItem value={-1}>Forever</MenuItem>
                    </Select>
                  </FormControl>
                  <TextField
                    fullWidth
                    label="Replication Factor"
                    type="number"
                    value={topicToEdit.replicationFactor}
                    disabled
                    sx={{ mb: 2 }}
                    helperText="Replication factor cannot be changed"
                  />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Current Statistics</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6} sm={3}>
                      <Typography variant="body2" color="textSecondary">Messages</Typography>
                      <Typography variant="h6">{topicToEdit.messageCount.toLocaleString()}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Typography variant="body2" color="textSecondary">Total Size</Typography>
                      <Typography variant="h6">{topicToEdit.totalSize}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Typography variant="body2" color="textSecondary">Producer Rate</Typography>
                      <Typography variant="h6">{topicToEdit.producerRate.toFixed(1)}/s</Typography>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Typography variant="body2" color="textSecondary">Consumer Lag</Typography>
                      <Typography variant="h6">{topicToEdit.consumerLag}</Typography>
                    </Grid>
                  </Grid>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTopicSettingsOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveTopicSettings}>
            Save Settings
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Delete Topic</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete topic "{topicToDelete}"? This action cannot be undone and will permanently remove all messages in this topic.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            color="error" 
            onClick={handleDeleteExecute}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Delete'}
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

export default KafkaTopicManager;