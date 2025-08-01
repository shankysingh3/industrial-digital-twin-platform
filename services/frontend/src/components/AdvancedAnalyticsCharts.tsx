import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Switch,
  FormControlLabel,
  Tooltip
} from '@mui/material';
import {
  Timeline as TimelineIcon,
  TrendingUp as TrendingUpIcon,
  Thermostat as TempIcon,
  Speed as PressureIcon,
  LocalGasStation as GasIcon,
  Water as WaterIcon,
  Bolt as EnergyIcon,
  Warning as WarningIcon,
  Settings as SettingsIcon,
  Fullscreen as FullscreenIcon
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  ComposedChart,
  RadialBarChart,
  RadialBar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
  ReferenceArea,
  PieChart,
  Pie,
  Treemap,
  Sankey,
  FunnelChart,
  Funnel,
  LabelList
} from 'recharts';

// Specialized chart data for oil & gas operations
const generateEmissionsData = () => {
  const data = [];
  const now = new Date();
  for (let i = 23; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60 * 60 * 1000);
    data.push({
      time: time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      CO2: 120 + Math.random() * 20 - 10,
      CH4: 8 + Math.random() * 4 - 2,
      NOx: 15 + Math.random() * 6 - 3,
      SOx: 5 + Math.random() * 2 - 1,
      limit_CO2: 140,
      limit_CH4: 12,
      limit_NOx: 20
    });
  }
  return data;
};

const generateEfficiencyData = () => {
  return [
    { name: 'Distillation Unit 1', efficiency: 87, target: 90, capacity: 95 },
    { name: 'Distillation Unit 2', efficiency: 92, target: 90, capacity: 88 },
    { name: 'Cracking Unit', efficiency: 78, target: 85, capacity: 82 },
    { name: 'Reformer', efficiency: 85, target: 88, capacity: 91 },
    { name: 'Hydrotreater', efficiency: 91, target: 87, capacity: 93 }
  ];
};

const generateEnergyFlowData = () => {
  return {
    nodes: [
      { name: 'Natural Gas', color: '#8884d8' },
      { name: 'Steam Generation', color: '#82ca9d' },
      { name: 'Electricity', color: '#ffc658' },
      { name: 'Process Heat', color: '#ff7c7c' },
      { name: 'Distillation', color: '#8dd1e1' },
      { name: 'Cracking', color: '#d084d0' },
      { name: 'Utilities', color: '#87d068' }
    ],
    links: [
      { source: 0, target: 1, value: 450 },
      { source: 0, target: 2, value: 280 },
      { source: 1, target: 3, value: 380 },
      { source: 2, target: 4, value: 150 },
      { source: 3, target: 4, value: 200 },
      { source: 3, target: 5, value: 180 },
      { source: 2, target: 6, value: 130 }
    ]
  };
};

const generateCorrelationData = () => {
  const data = [];
  for (let i = 0; i < 50; i++) {
    const temp = 300 + Math.random() * 200;
    const pressure = 5 + temp * 0.02 + Math.random() * 3;
    const efficiency = 100 - (temp - 350) * 0.1 - (pressure - 8) * 2 + Math.random() * 10;
    data.push({
      temperature: temp,
      pressure: pressure,
      efficiency: Math.max(60, Math.min(100, efficiency)),
      size: 20 + Math.random() * 30
    });
  }
  return data;
};

const generateHeatMapData = () => {
  const data: any[] = [];
  const hours = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'];
  const units = ['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4', 'Unit 5'];
  
  hours.forEach((hour, hourIndex) => {
    units.forEach((unit, unitIndex) => {
      data.push({
        hour,
        unit,
        value: 60 + Math.random() * 40,
        hourIndex,
        unitIndex
      });
    });
  });
  return data;
};

const generateBoxPlotData = () => {
  return [
    {
      name: 'CO2',
      min: 95,
      q1: 108,
      median: 125,
      q3: 142,
      max: 165,
      outliers: [85, 175, 180]
    },
    {
      name: 'CH4',
      min: 6,
      q1: 7.5,
      median: 9.2,
      q3: 11.8,
      max: 14,
      outliers: [4.5, 16.2]
    },
    {
      name: 'NOx',
      min: 12,
      q1: 14.5,
      median: 16.8,
      q3: 19.2,
      max: 22,
      outliers: [10, 25.5]
    }
  ];
};

const generateWaterQualityData = () => {
  const hours = [];
  const now = new Date();
  for (let i = 23; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60 * 60 * 1000);
    hours.push({
      time: time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      pH: 7.2 + Math.random() * 0.8 - 0.4,
      TDS: 450 + Math.random() * 100 - 50,
      turbidity: 2 + Math.random() * 3 - 1.5,
      temperature: 22 + Math.random() * 4 - 2,
      pH_min: 6.5,
      pH_max: 8.5,
      TDS_max: 500
    });
  }
  return hours;
};

const generateProductionData = () => {
  return [
    { product: 'Gasoline', target: 1200, actual: 1150, yield: 95.8 },
    { product: 'Diesel', target: 800, actual: 820, yield: 102.5 },
    { product: 'Jet Fuel', target: 400, actual: 385, yield: 96.3 },
    { product: 'Heavy Oil', target: 300, actual: 310, yield: 103.3 },
    { product: 'LPG', target: 150, actual: 145, yield: 96.7 }
  ];
};

const generateTreemapData = () => {
  return [
    {
      name: 'Energy Consumption',
      children: [
        { name: 'Natural Gas', size: 4500, fill: '#8884d8' },
        { name: 'Electricity', size: 2800, fill: '#82ca9d' },
        { name: 'Steam', size: 1900, fill: '#ffc658' },
        { name: 'Compressed Air', size: 800, fill: '#ff7c7c' },
        { name: 'Cooling Water', size: 1200, fill: '#8dd1e1' }
      ]
    }
  ];
};

interface AdvancedAnalyticsChartsProps {
  selectedMetric?: string;
  timeRange?: string;
}

const AdvancedAnalyticsCharts: React.FC<AdvancedAnalyticsChartsProps> = ({
  selectedMetric = 'emissions',
  timeRange = '24h'
}) => {
  const [chartType, setChartType] = useState('multi_line');
  const [showThresholds, setShowThresholds] = useState(true);
  const [dataOverlay, setDataOverlay] = useState('none');

  const emissionsData = generateEmissionsData();
  const efficiencyData = generateEfficiencyData();
  const energyFlowData = generateEnergyFlowData();
  const correlationData = generateCorrelationData();
  const waterQualityData = generateWaterQualityData();
  const productionData = generateProductionData();
  const heatMapData = generateHeatMapData();
  const boxPlotData = generateBoxPlotData();
  const treemapData = generateTreemapData();

  const renderEmissionsChart = () => {
    switch (chartType) {
      case 'multi_line':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={emissionsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Line type="monotone" dataKey="CO2" stroke="#8884d8" strokeWidth={2} name="CO2 (kg/h)" />
              <Line type="monotone" dataKey="CH4" stroke="#82ca9d" strokeWidth={2} name="CH4 (kg/h)" />
              <Line type="monotone" dataKey="NOx" stroke="#ffc658" strokeWidth={2} name="NOx (kg/h)" />
              <Line type="monotone" dataKey="SOx" stroke="#ff7c7c" strokeWidth={2} name="SOx (kg/h)" />
              {showThresholds && (
                <>
                  <ReferenceLine y={140} stroke="#f44336" strokeDasharray="5 5" label="CO2 Limit" />
                  <ReferenceLine y={12} stroke="#ff9800" strokeDasharray="5 5" label="CH4 Limit" />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        );

      case 'stacked_area':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={emissionsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Area type="monotone" dataKey="CO2" stackId="1" stroke="#8884d8" fill="#8884d8" />
              <Area type="monotone" dataKey="CH4" stackId="1" stroke="#82ca9d" fill="#82ca9d" />
              <Area type="monotone" dataKey="NOx" stackId="1" stroke="#ffc658" fill="#ffc658" />
              <Area type="monotone" dataKey="SOx" stackId="1" stroke="#ff7c7c" fill="#ff7c7c" />
            </AreaChart>
          </ResponsiveContainer>
        );

      case 'correlation':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <ScatterChart data={correlationData}>
              <CartesianGrid />
              <XAxis dataKey="temperature" name="Temperature" unit="°C" />
              <YAxis dataKey="pressure" name="Pressure" unit=" bar" />
              <RechartsTooltip cursor={{ strokeDasharray: '3 3' }} />
              <Scatter dataKey="efficiency" fill="#8884d8" />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case 'heat_map':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={emissionsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Area type="monotone" dataKey="CO2" fill="url(#colorCO2)" stroke="#8884d8" />
              <Area type="monotone" dataKey="CH4" fill="url(#colorCH4)" stroke="#82ca9d" />
              <defs>
                <linearGradient id="colorCO2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8884d8" stopOpacity={0.1}/>
                </linearGradient>
                <linearGradient id="colorCH4" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#82ca9d" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
            </AreaChart>
          </ResponsiveContainer>
        );

      case 'box_plot':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={boxPlotData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Bar dataKey="q1" fill="#e0e0e0" name="Q1-Q3 Range" />
              <Bar dataKey="median" fill="#8884d8" name="Median" />
              <ReferenceLine y={0} stroke="#000" />
            </BarChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  const renderEfficiencyChart = () => {
    switch (chartType) {
      case 'treemap':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <Treemap
              data={treemapData[0].children}
              dataKey="size"
              aspectRatio={4/3}
              stroke="#fff"
              fill="#8884d8"
              content={<div />}
            />
          </ResponsiveContainer>
        );
      
      default:
        return (
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Bar dataKey="efficiency" fill="#8884d8" name="Current Efficiency %" />
              <Line type="monotone" dataKey="target" stroke="#ff7c7c" strokeWidth={3} name="Target %" />
              <Line type="monotone" dataKey="capacity" stroke="#82ca9d" strokeWidth={2} name="Capacity %" />
            </ComposedChart>
          </ResponsiveContainer>
        );
    }
  };

  const renderWaterQualityChart = () => (
    <ResponsiveContainer width="100%" height={400}>
      <ComposedChart data={waterQualityData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="time" />
        <YAxis yAxisId="left" />
        <YAxis yAxisId="right" orientation="right" />
        <RechartsTooltip />
        <Legend />
        <Area yAxisId="left" type="monotone" dataKey="pH" fill="#8884d8" stroke="#8884d8" name="pH Level" />
        <Bar yAxisId="right" dataKey="TDS" fill="#82ca9d" name="TDS (ppm)" />
        <Line yAxisId="left" type="monotone" dataKey="turbidity" stroke="#ffc658" strokeWidth={2} name="Turbidity (NTU)" />
        {showThresholds && (
          <>
            <ReferenceLine yAxisId="left" y={6.5} stroke="#f44336" strokeDasharray="5 5" label="pH Min" />
            <ReferenceLine yAxisId="left" y={8.5} stroke="#f44336" strokeDasharray="5 5" label="pH Max" />
            <ReferenceLine yAxisId="right" y={500} stroke="#ff9800" strokeDasharray="5 5" label="TDS Limit" />
          </>
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );

  const renderProductionChart = () => {
    switch (chartType) {
      case 'funnel':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <FunnelChart>
              <RechartsTooltip />
              <Funnel
                dataKey="actual"
                data={productionData}
                isAnimationActive
                fill="#8884d8"
              >
                <LabelList position="center" fill="#fff" />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        );
      
      default:
        return (
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={productionData} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="product" type="category" width={80} />
              <RechartsTooltip />
              <Legend />
              <Bar dataKey="target" fill="#e0e0e0" name="Target (bbl/day)" />
              <Bar dataKey="actual" fill="#8884d8" name="Actual (bbl/day)" />
              <Line dataKey="yield" stroke="#ff7c7c" strokeWidth={3} name="Yield %" />
            </ComposedChart>
          </ResponsiveContainer>
        );
    }
  };

  const renderRadialChart = () => (
    <ResponsiveContainer width="100%" height={400}>
      <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="80%" data={efficiencyData}>
        <RadialBar label={{ position: 'insideStart', fill: '#fff' }} background dataKey="efficiency" />
        <Legend iconSize={18} layout="vertical" verticalAlign="middle" align="right" />
        <RechartsTooltip />
      </RadialBarChart>
    </ResponsiveContainer>
  );

  const getChartByMetric = () => {
    switch (selectedMetric) {
      case 'emissions':
        return renderEmissionsChart();
      case 'efficiency':
        return renderEfficiencyChart();
      case 'water_quality':
        return renderWaterQualityChart();
      case 'production':
        return renderProductionChart();
      case 'radial':
        return renderRadialChart();
      default:
        return renderEmissionsChart();
    }
  };

  const getChartTitle = () => {
    switch (selectedMetric) {
      case 'emissions':
        return 'Emissions Monitoring';
      case 'efficiency':
        return 'Equipment Efficiency Analysis';
      case 'water_quality':
        return 'Water Quality Parameters';
      case 'production':
        return 'Production Yield Analysis';
      case 'radial':
        return 'Equipment Performance Overview';
      default:
        return 'Real-time Analytics';
    }
  };

  const getChartIcon = () => {
    switch (selectedMetric) {
      case 'emissions':
        return <GasIcon />;
      case 'efficiency':
        return <TrendingUpIcon />;
      case 'water_quality':
        return <WaterIcon />;
      case 'production':
        return <EnergyIcon />;
      case 'radial':
        return <TimelineIcon />;
      default:
        return <TimelineIcon />;
    }
  };

  return (
    <Box>
      {/* Chart Controls */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Chart Type</InputLabel>
              <Select
                value={chartType}
                label="Chart Type"
                onChange={(e) => setChartType(e.target.value)}
              >
                <MenuItem value="multi_line">Multi-Line Trend</MenuItem>
                <MenuItem value="stacked_area">Stacked Area</MenuItem>
                <MenuItem value="correlation">Correlation Plot</MenuItem>
                <MenuItem value="heat_map">Heat Map</MenuItem>
                <MenuItem value="box_plot">Box Plot</MenuItem>
                <MenuItem value="treemap">Treemap</MenuItem>
                <MenuItem value="funnel">Funnel Chart</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Data Overlay</InputLabel>
              <Select
                value={dataOverlay}
                label="Data Overlay"
                onChange={(e) => setDataOverlay(e.target.value)}
              >
                <MenuItem value="none">None</MenuItem>
                <MenuItem value="alerts">Alert Zones</MenuItem>
                <MenuItem value="maintenance">Maintenance Events</MenuItem>
                <MenuItem value="weather">Weather Impact</MenuItem>
                <MenuItem value="production">Production Changes</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={showThresholds}
                  onChange={(e) => setShowThresholds(e.target.checked)}
                  size="small"
                />
              }
              label="Show Thresholds"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Tooltip title="Chart Settings">
                <IconButton size="small" onClick={() => window.postMessage({type: 'openChartSettings'}, '*')}>
                  <SettingsIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Fullscreen">
                <IconButton size="small" onClick={() => window.postMessage({type: 'openFullScreen'}, '*')}>
                  <FullscreenIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </Grid>

        </Grid>
      </Paper>

      {/* Main Chart */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {getChartIcon()}
            {getChartTitle()}
            <Chip label={timeRange} size="small" color="primary" sx={{ ml: 'auto' }} />
          </Typography>
          
          {getChartByMetric()}
          
          {/* Chart Insights */}
          <Box sx={{ mt: 2, p: 2, bgcolor: 'rgba(0,0,0,0.05)', borderRadius: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Key Insights:
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {selectedMetric === 'emissions' && (
                <>
                  <Chip label="CO2 trending upward" color="warning" size="small" />
                  <Chip label="NOx within limits" color="success" size="small" />
                  <Chip label="CH4 spike detected at 14:30" color="error" size="small" />
                  {chartType === 'correlation' && <Chip label="Strong temp-pressure correlation" color="info" size="small" />}
                  {chartType === 'box_plot' && <Chip label="3 outliers detected" color="warning" size="small" />}
                </>
              )}
              {selectedMetric === 'efficiency' && (
                <>
                  <Chip label="Unit 2 exceeding target" color="success" size="small" />
                  <Chip label="Cracking unit below target" color="warning" size="small" />
                  <Chip label="Overall efficiency: 86.6%" color="info" size="small" />
                  {chartType === 'treemap' && <Chip label="Natural gas 45% of energy use" color="info" size="small" />}
                </>
              )}
              {selectedMetric === 'water_quality' && (
                <>
                  <Chip label="pH stable within range" color="success" size="small" />
                  <Chip label="TDS approaching limit" color="warning" size="small" />
                  <Chip label="Temperature optimal" color="success" size="small" />
                </>
              )}
              {selectedMetric === 'production' && (
                <>
                  <Chip label="Diesel output exceeding target" color="success" size="small" />
                  <Chip label="Gasoline slightly below target" color="warning" size="small" />
                  <Chip label="Overall yield: 98.9%" color="success" size="small" />
                  {chartType === 'funnel' && <Chip label="Gasoline bottleneck identified" color="warning" size="small" />}
                </>
              )}
            </Box>
          </Box>

        </CardContent>
      </Card>
    </Box>
  );
};

export default AdvancedAnalyticsCharts;