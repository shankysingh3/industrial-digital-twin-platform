import React, { useRef, useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  Switch,
  FormControlLabel,
  Card,
  CardContent,
  Grid,
  Chip,
  IconButton,
  Tooltip,
  Alert
} from '@mui/material';
import {
  ThreeDRotation as ThreeDIcon,
  ViewInAr as ViewArIcon,
  Thermostat as TempIcon,
  Speed as PressureIcon,
  Air as EmissionIcon,
  Water as WaterIcon,
  LocalFireDepartment as FireIcon,
  Warning as WarningIcon,
  Settings as SettingsIcon,
  Fullscreen as FullscreenIcon
} from '@mui/icons-material';

// Mock Three.js-style interface (in real implementation, you'd use actual Three.js)
interface Mock3DVisualization {
  facilityModel: string;
  viewMode: '3d' | '2d' | 'sectional';
  dataOverlay: 'temperature' | 'pressure' | 'emissions' | 'flow' | 'none';
  timeRange: string;
  alertsVisible: boolean;
  equipmentLabels: boolean;
}

interface EquipmentData {
  id: string;
  name: string;
  type: string;
  status: 'normal' | 'warning' | 'critical';
  temperature: number;
  pressure: number;
  emissions: number;
  position: { x: number; y: number; z: number };
}

const Advanced3DVisualization: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [config, setConfig] = useState<Mock3DVisualization>({
    facilityModel: 'refinery_main',
    viewMode: '3d',
    dataOverlay: 'temperature',
    timeRange: '1h',
    alertsVisible: true,
    equipmentLabels: true
  });

  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date());
  const [equipmentData, setEquipmentData] = useState<EquipmentData[]>([
    {
      id: 'DIST_01',
      name: 'Crude Distillation Unit',
      type: 'Distillation Tower',
      status: 'normal',
      temperature: 380,
      pressure: 2.4,
      emissions: 12.5,
      position: { x: 0, y: 0, z: 0 }
    },
    {
      id: 'PUMP_07',
      name: 'Feed Pump 7',
      type: 'Centrifugal Pump',
      status: 'warning',
      temperature: 85,
      pressure: 15.2,
      emissions: 0.8,
      position: { x: -20, y: -5, z: 10 }
    },
    {
      id: 'HEX_23',
      name: 'Heat Exchanger 23',
      type: 'Shell & Tube',
      status: 'critical',
      temperature: 420,
      pressure: 8.1,
      emissions: 5.2,
      position: { x: 15, y: 8, z: -5 }
    }
  ]);

  // Real-time data simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setEquipmentData(prevData => 
        prevData.map(equipment => ({
          ...equipment,
          temperature: equipment.temperature + (Math.random() - 0.5) * 10,
          pressure: Math.max(0, equipment.pressure + (Math.random() - 0.5) * 2),
          emissions: Math.max(0, equipment.emissions + (Math.random() - 0.5) * 1),
          status: Math.random() > 0.95 ? 
            (equipment.status === 'critical' ? 'warning' : 
             equipment.status === 'warning' ? 'normal' :
             Math.random() > 0.5 ? 'warning' : 'critical') : 
            equipment.status
        }))
      );
      setLastUpdateTime(new Date());
      
      // Re-render visualization with new data
      if (!isLoading) {
        initializeVisualization();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    // Initialize 3D visualization
    initializeVisualization();
  }, [config]);

  const initializeVisualization = () => {
    setIsLoading(true);
    
    // Mock 3D scene initialization
    setTimeout(() => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          // Mock 3D rendering - in real implementation, use Three.js
          ctx.clearRect(0, 0, 800, 600);
          ctx.fillStyle = '#1a1a2e';
          ctx.fillRect(0, 0, 800, 600);
          
          // Draw mock facility
          drawMockFacility(ctx);
          
          // Draw equipment with data overlay
          drawEquipmentWithOverlay(ctx);
        }
      }
      setIsLoading(false);
    }, 1000);
  };

  const drawMockFacility = (ctx: CanvasRenderingContext2D) => {
    // Mock facility structure
    ctx.strokeStyle = '#4a90e2';
    ctx.lineWidth = 2;
    
    // Main structures
    ctx.strokeRect(100, 100, 200, 400); // Distillation tower
    ctx.strokeRect(350, 200, 150, 200); // Reactor vessel
    ctx.strokeRect(550, 150, 100, 300); // Storage tank
    
    // Pipelines
    ctx.beginPath();
    ctx.moveTo(300, 300);
    ctx.lineTo(350, 300);
    ctx.moveTo(500, 300);
    ctx.lineTo(550, 300);
    ctx.stroke();
  };

  const drawEquipmentWithOverlay = (ctx: CanvasRenderingContext2D) => {
    equipmentData.forEach((equipment, index) => {
      const x = 150 + index * 200;
      const y = 300;
      
      // Equipment representation with improved visuals
      const statusColor = getStatusColor(equipment.status);
      ctx.fillStyle = statusColor;
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, 2 * Math.PI);
      ctx.fill();
      
      // Add equipment outline
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Data overlay based on selected type
      if (config.dataOverlay !== 'none') {
        const value = getOverlayValue(equipment, config.dataOverlay);
        const maxValue = config.dataOverlay === 'temperature' ? 500 : 
                        config.dataOverlay === 'pressure' ? 20 : 
                        config.dataOverlay === 'emissions' ? 20 : 100;
        const intensity = Math.min(value / maxValue, 1);
        
        // Enhanced heat map effect with better colors
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, 50);
        if (config.dataOverlay === 'temperature') {
          gradient.addColorStop(0, `rgba(255, ${100 + intensity * 155}, 0, 0.8)`);
          gradient.addColorStop(1, `rgba(255, ${100 + intensity * 155}, 0, 0.1)`);
        } else if (config.dataOverlay === 'pressure') {
          gradient.addColorStop(0, `rgba(0, ${100 + intensity * 155}, 255, 0.8)`);
          gradient.addColorStop(1, `rgba(0, ${100 + intensity * 155}, 255, 0.1)`);
        } else if (config.dataOverlay === 'emissions') {
          gradient.addColorStop(0, `rgba(${100 + intensity * 155}, 0, 100, 0.8)`);
          gradient.addColorStop(1, `rgba(${100 + intensity * 155}, 0, 100, 0.1)`);
        } else {
          gradient.addColorStop(0, `rgba(0, 255, ${100 + intensity * 155}, 0.8)`);
          gradient.addColorStop(1, `rgba(0, 255, ${100 + intensity * 155}, 0.1)`);
        }
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, 50, 0, 2 * Math.PI);
        ctx.fill();
      }
      
      // Equipment type icon (simplified representation)
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      const icon = equipment.type === 'Distillation Tower' ? '🏗️' : 
                   equipment.type === 'Centrifugal Pump' ? '⚙️' : '🔥';
      ctx.fillText(icon, x, y + 5);
      
      // Equipment labels with improved positioning
      if (config.equipmentLabels) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        
        // Equipment name
        ctx.fillText(equipment.name, x, y + 70);
        
        // Data value with unit
        ctx.font = '12px Arial';
        const value = getOverlayValue(equipment, config.dataOverlay);
        const unit = getOverlayUnit(config.dataOverlay);
        ctx.fillText(`${value.toFixed(1)}${unit}`, x, y + 85);
        
        // Status indicator
        ctx.font = 'bold 10px Arial';
        ctx.fillStyle = statusColor;
        ctx.fillText(equipment.status.toUpperCase(), x, y + 100);
      }
      
      // Alert indicators
      if (config.alertsVisible && equipment.status !== 'normal') {
        ctx.fillStyle = equipment.status === 'critical' ? '#ff0000' : '#ff9800';
        ctx.beginPath();
        ctx.arc(x + 20, y - 20, 8, 0, 2 * Math.PI);
        ctx.fill();
        
        // Alert icon
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('!', x + 20, y - 15);
      }
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return '#4caf50';
      case 'warning': return '#ff9800';
      case 'critical': return '#f44336';
      default: return '#757575';
    }
  };

  const getOverlayValue = (equipment: EquipmentData, overlay: string) => {
    switch (overlay) {
      case 'temperature': return equipment.temperature;
      case 'pressure': return equipment.pressure;
      case 'emissions': return equipment.emissions;
      case 'flow': return equipment.pressure * 10; // Mock flow calculation
      default: return 0;
    }
  };

  const getOverlayUnit = (overlay: string) => {
    switch (overlay) {
      case 'temperature': return '°C';
      case 'pressure': return ' bar';
      case 'emissions': return ' kg/h';
      case 'flow': return ' m³/h';
      default: return '';
    }
  };

  const getOverlayIcon = (overlay: string) => {
    switch (overlay) {
      case 'temperature': return <TempIcon />;
      case 'pressure': return <PressureIcon />;
      case 'emissions': return <EmissionIcon />;
      case 'flow': return <WaterIcon />;
      default: return <ThreeDIcon />;
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ViewArIcon />
        3D Facility Visualization
      </Typography>

      {/* Controls Panel */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Facility Model</InputLabel>
              <Select
                value={config.facilityModel}
                label="Facility Model"
                onChange={(e) => setConfig({ ...config, facilityModel: e.target.value })}
              >
                <MenuItem value="refinery_main">Main Refinery</MenuItem>
                <MenuItem value="gas_plant">Gas Processing Plant</MenuItem>
                <MenuItem value="water_treatment">Water Treatment Facility</MenuItem>
                <MenuItem value="tank_farm">Tank Farm</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>View Mode</InputLabel>
              <Select
                value={config.viewMode}
                label="View Mode"
                onChange={(e) => setConfig({ ...config, viewMode: e.target.value as any })}
              >
                <MenuItem value="3d">3D Perspective</MenuItem>
                <MenuItem value="2d">2D Top View</MenuItem>
                <MenuItem value="sectional">Cross Section</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Data Overlay</InputLabel>
              <Select
                value={config.dataOverlay}
                label="Data Overlay"
                onChange={(e) => setConfig({ ...config, dataOverlay: e.target.value as any })}
              >
                <MenuItem value="none">None</MenuItem>
                <MenuItem value="temperature">Temperature</MenuItem>
                <MenuItem value="pressure">Pressure</MenuItem>
                <MenuItem value="emissions">Emissions</MenuItem>
                <MenuItem value="flow">Flow Rates</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Time Range</InputLabel>
              <Select
                value={config.timeRange}
                label="Time Range"
                onChange={(e) => setConfig({ ...config, timeRange: e.target.value })}
              >
                <MenuItem value="1h">Last Hour</MenuItem>
                <MenuItem value="4h">Last 4 Hours</MenuItem>
                <MenuItem value="24h">Last 24 Hours</MenuItem>
                <MenuItem value="7d">Last 7 Days</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControlLabel
              control={
                <Switch
                  checked={config.alertsVisible}
                  onChange={(e) => setConfig({ ...config, alertsVisible: e.target.checked })}
                  size="small"
                />
              }
              label="Show Alerts"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControlLabel
              control={
                <Switch
                  checked={config.equipmentLabels}
                  onChange={(e) => setConfig({ ...config, equipmentLabels: e.target.checked })}
                  size="small"
                />
              }
              label="Equipment Labels"
            />
          </Grid>

        </Grid>
      </Paper>

      <Grid container spacing={2}>
        
        {/* 3D Visualization Canvas */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ position: 'relative', height: 600 }}>
            {isLoading && (
              <Box sx={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                bgcolor: 'rgba(0,0,0,0.7)',
                zIndex: 10
              }}>
                <Typography color="white">Loading 3D Model...</Typography>
              </Box>
            )}
            
            <canvas
              ref={canvasRef}
              width={800}
              height={600}
              style={{ 
                width: '100%', 
                height: '100%', 
                border: '1px solid #ddd',
                cursor: 'grab',
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
              }}
              onClick={(e) => {
                // Improved equipment selection with better hit detection
                const rect = e.currentTarget.getBoundingClientRect();
                const scaleX = 800 / rect.width;
                const scaleY = 600 / rect.height;
                const clickX = (e.clientX - rect.left) * scaleX;
                const clickY = (e.clientY - rect.top) * scaleY;
                
                // Check each equipment position
                equipmentData.forEach((equipment, index) => {
                  const equipX = 150 + index * 200;
                  const equipY = 300;
                  const distance = Math.sqrt(Math.pow(clickX - equipX, 2) + Math.pow(clickY - equipY, 2));
                  
                  // Hit detection radius (considering equipment size + overlay)
                  if (distance <= 50) {
                    setSelectedEquipment(equipment);
                  }
                });
              }}
              onMouseMove={(e) => {
                // Add hover effects
                const canvas = e.currentTarget;
                const rect = canvas.getBoundingClientRect();
                const scaleX = 800 / rect.width;
                const scaleY = 600 / rect.height;
                const hoverX = (e.clientX - rect.left) * scaleX;
                const hoverY = (e.clientY - rect.top) * scaleY;
                
                let isOverEquipment = false;
                equipmentData.forEach((equipment, index) => {
                  const equipX = 150 + index * 200;
                  const equipY = 300;
                  const distance = Math.sqrt(Math.pow(hoverX - equipX, 2) + Math.pow(hoverY - equipY, 2));
                  
                  if (distance <= 50) {
                    isOverEquipment = true;
                  }
                });
                
                canvas.style.cursor = isOverEquipment ? 'pointer' : 'grab';
              }}
            />

            {/* Overlay Controls */}
            <Box sx={{ 
              position: 'absolute', 
              top: 10, 
              right: 10, 
              display: 'flex', 
              flexDirection: 'column', 
              gap: 1 
            }}>
              <Tooltip title="Fullscreen">
                <IconButton size="small" sx={{ bgcolor: 'rgba(0,0,0,0.7)', color: 'white' }}>
                  <FullscreenIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Settings">
                <IconButton size="small" sx={{ bgcolor: 'rgba(0,0,0,0.7)', color: 'white' }}>
                  <SettingsIcon />
                </IconButton>
              </Tooltip>
            </Box>

            {/* Data Overlay Legend */}
            {config.dataOverlay !== 'none' && (
              <Box sx={{ 
                position: 'absolute', 
                bottom: 10, 
                left: 10, 
                bgcolor: 'rgba(0,0,0,0.8)', 
                color: 'white', 
                p: 1, 
                borderRadius: 1,
                minWidth: 200
              }}>
                <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  {getOverlayIcon(config.dataOverlay)}
                  {config.dataOverlay.charAt(0).toUpperCase() + config.dataOverlay.slice(1)} Overlay
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Box sx={{ width: 20, height: 10, bgcolor: '#4caf50' }} />
                  <Typography variant="caption">Normal</Typography>
                  <Box sx={{ width: 20, height: 10, bgcolor: '#ff9800' }} />
                  <Typography variant="caption">Warning</Typography>
                  <Box sx={{ width: 20, height: 10, bgcolor: '#f44336' }} />
                  <Typography variant="caption">Critical</Typography>
                </Box>
                <Typography variant="caption" sx={{ opacity: 0.7 }}>
                  Last update: {lastUpdateTime.toLocaleTimeString()}
                </Typography>
              </Box>
            )}
            
            {/* Real-time status indicator */}
            <Box sx={{ 
              position: 'absolute', 
              top: 10, 
              left: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              bgcolor: 'rgba(0,0,0,0.7)',
              color: 'white',
              p: 1,
              borderRadius: 1
            }}>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: 'success.main',
                  animation: 'pulse 2s infinite'
                }}
              />
              <Typography variant="caption">Live Data</Typography>
            </Box>
          </Paper>
        </Grid>

        {/* Equipment Details Panel */}
        <Grid item xs={12} md={4}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, height: 600, overflow: 'auto' }}>
            
            {/* Active Alerts */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WarningIcon color="warning" />
                  Active Alerts
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Alert severity="error">
                    <strong>HEX_23:</strong> Temperature exceeds limit (420°C)
                  </Alert>
                  <Alert severity="warning">
                    <strong>PUMP_07:</strong> Vibration levels elevated
                  </Alert>
                </Box>
              </CardContent>
            </Card>

            {/* Selected Equipment Details */}
            {selectedEquipment ? (
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {selectedEquipment.name}
                  </Typography>
                  <Chip 
                    label={selectedEquipment.status.toUpperCase()} 
                    color={selectedEquipment.status === 'normal' ? 'success' : 
                           selectedEquipment.status === 'warning' ? 'warning' : 'error'}
                    size="small"
                    sx={{ mb: 2 }}
                  />
                  
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Temperature</Typography>
                      <Typography variant="h6">{selectedEquipment.temperature}°C</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Pressure</Typography>
                      <Typography variant="h6">{selectedEquipment.pressure} bar</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Emissions</Typography>
                      <Typography variant="h6">{selectedEquipment.emissions} kg/h</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">Type</Typography>
                      <Typography variant="body1">{selectedEquipment.type}</Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent>
                  <Typography variant="body2" color="textSecondary" textAlign="center">
                    Click on equipment in the 3D view to see details
                  </Typography>
                </CardContent>
              </Card>
            )}

            {/* Equipment Summary */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Equipment Summary
                </Typography>
                {equipmentData.map((equipment) => (
                  <Box 
                    key={equipment.id}
                    sx={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      py: 1,
                      borderBottom: '1px solid #eee',
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.05)' }
                    }}
                    onClick={() => setSelectedEquipment(equipment)}
                  >
                    <Box>
                      <Typography variant="body2" fontWeight="bold">
                        {equipment.name}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {equipment.id}
                      </Typography>
                    </Box>
                    <Chip 
                      label={equipment.status} 
                      color={equipment.status === 'normal' ? 'success' : 
                             equipment.status === 'warning' ? 'warning' : 'error'}
                      size="small"
                    />
                  </Box>
                ))}
              </CardContent>
            </Card>

          </Box>
        </Grid>

      </Grid>
    </Box>
  );
};

export default Advanced3DVisualization;