import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Paper,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
} from '@mui/material';
import {
  Factory as FactoryIcon,
  Warning as WarningIcon,
  Build as BuildIcon,
  TrendingUp as TrendingUpIcon,
  Circle as CircleIcon,
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import axios from 'axios';

import { formatDistanceToNow } from 'date-fns';

const Dashboard: React.FC = () => {
  // Mock dashboard data (replace with real API when backend is working)
  const { data: dashboardData, isLoading } = useQuery(
    'dashboard-overview',
    async () => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Return mock data that matches the API structure
      return {
        assets: {
          total_assets: 1247,
          active_assets: 1189,
          maintenance_assets: 23,
          offline_assets: 35,
          critical_assets: 156
        },
        alerts: {
          total_alerts: 47,
          critical_alerts: 3,
          high_alerts: 12,
          medium_alerts: 22,
          low_alerts: 10,
          unacknowledged_alerts: 15
        },
        maintenance: {
          scheduled_maintenance: 18,
          overdue_maintenance: 5,
          in_progress_maintenance: 8,
          completed_today: 12,
          upcoming_week: 45
        },
        performance_metrics: [
          {
            name: "Overall Equipment Effectiveness",
            value: 87.5,
            unit: "%",
            trend: "up",
            change_percent: 2.3
          },
          {
            name: "Energy Efficiency",
            value: 92.1,
            unit: "%", 
            trend: "stable",
            change_percent: 0.1
          },
          {
            name: "Production Rate",
            value: 1456.7,
            unit: "units/hour",
            trend: "up",
            change_percent: 1.8
          },
          {
            name: "Quality Index",
            value: 98.2,
            unit: "%",
            trend: "down",
            change_percent: -0.5
          }
        ],
        recent_alerts: [
          {
            alert_id: 1001,
            asset_name: "Distillation Column T-101",
            alert_type: "threshold_exceeded",
            severity: "Critical",
            message: "Temperature exceeded critical threshold (195°C)",
            created_at: new Date(Date.now() - 15 * 60000).toISOString(),
            acknowledged: false
          },
          {
            alert_id: 1002,
            asset_name: "Primary Clarifier PC-201", 
            alert_type: "maintenance_due",
            severity: "High",
            message: "Scheduled maintenance overdue by 2 days",
            created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
            acknowledged: true
          },
          {
            alert_id: 1003,
            asset_name: "Aeration Tank AT-301",
            alert_type: "sensor_failure",
            severity: "Medium",
            message: "Dissolved oxygen sensor communication lost",
            created_at: new Date(Date.now() - 4 * 3600000).toISOString(),
            acknowledged: false
          }
        ],
        system_health: {
          database: "healthy",
          redis: "healthy", 
          kafka: "healthy",
          nifi: "healthy",
          overall_status: "healthy",
          uptime_hours: 168.5,
          cpu_usage: 45.2,
          memory_usage: 62.8,
          disk_usage: 78.1
        }
      };
    },
    {
      refetchInterval: 30000, // Refresh every 30 seconds
    }
  );

  if (isLoading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography>Loading dashboard...</Typography>
      </Box>
    );
  }

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Overview Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <FactoryIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Total Assets
                  </Typography>
                  <Typography variant="h4">
                    {dashboardData?.assets?.total_assets || 0}
                  </Typography>
                  <Typography variant="body2" color="success.main">
                    {dashboardData?.assets?.active_assets || 0} Active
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
                <WarningIcon sx={{ fontSize: 40, color: 'error.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Active Alerts
                  </Typography>
                  <Typography variant="h4">
                    {dashboardData?.alerts?.total_alerts || 0}
                  </Typography>
                  <Typography variant="body2" color="error.main">
                    {dashboardData?.alerts?.critical_alerts || 0} Critical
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
                <BuildIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Maintenance
                  </Typography>
                  <Typography variant="h4">
                    {dashboardData?.maintenance?.scheduled_maintenance || 0}
                  </Typography>
                  <Typography variant="body2" color="warning.main">
                    {dashboardData?.maintenance?.overdue_maintenance || 0} Overdue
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
                    OEE
                  </Typography>
                  <Typography variant="h4">
                    {dashboardData?.performance_metrics?.[0]?.value || 0}%
                  </Typography>
                  <Typography 
                    variant="body2" 
                    color={dashboardData?.performance_metrics?.[0]?.trend === 'up' ? 'success.main' : 'error.main'}
                  >
                    {dashboardData?.performance_metrics?.[0]?.change_percent || 0}%
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Recent Alerts */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Recent Alerts
            </Typography>
            <List>
              {dashboardData?.recent_alerts?.slice(0, 5).map((alert: any) => (
                <ListItem key={alert.alert_id}>
                  <ListItemIcon>
                    <CircleIcon 
                      sx={{ 
                        fontSize: 12, 
                        color: getSeverityColor(alert.severity) + '.main'
                      }} 
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={alert.asset_name}
                    secondary={
                      <Box>
                        <Typography variant="body2" color="text.primary">
                          {alert.message}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                          <Chip 
                            label={alert.severity} 
                            size="small" 
                            color={getSeverityColor(alert.severity) as any}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                          </Typography>
                        </Box>
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Performance Metrics */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Key Performance Indicators
            </Typography>
            <List>
              {dashboardData?.performance_metrics?.map((metric: any, index: number) => (
                <ListItem key={index}>
                  <ListItemText
                    primary={metric.name}
                    secondary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="h6">
                          {metric.value} {metric.unit}
                        </Typography>
                        <Chip
                          label={`${metric.change_percent > 0 ? '+' : ''}${metric.change_percent}%`}
                          size="small"
                          color={metric.trend === 'up' ? 'success' : metric.trend === 'down' ? 'error' : 'default'}
                        />
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* System Health */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              System Health
            </Typography>
            <Grid container spacing={2}>
              {dashboardData?.system_health && Object.entries(dashboardData.system_health).map(([key, value]: [string, any]) => {
                if (typeof value === 'string' && ['healthy', 'unhealthy'].includes(value)) {
                  return (
                    <Grid item xs={6} sm={4} md={2} key={key}>
                      <Box sx={{ textAlign: 'center' }}>
                        <CircleIcon 
                          sx={{ 
                            fontSize: 16, 
                            color: value === 'healthy' ? 'success.main' : 'error.main',
                            mb: 1
                          }} 
                        />
                        <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                          {key.replace('_', ' ')}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {value}
                        </Typography>
                      </Box>
                    </Grid>
                  );
                }
                return null;
              })}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;