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
  Menu,
  MenuItem,
  Fab,
  FormControl,
  InputLabel,
  Select,
  Alert,
  Snackbar,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemButton,
  Collapse,
  Divider
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon,
  Factory as FactoryIcon,
  Build as BuildIcon,
  Memory as MemoryIcon,
  Settings as SettingsIcon,
  Upload as UploadIcon,
  Download as DownloadIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';

interface Asset {
  asset_id: string;
  asset_name: string;
  description?: string;
  asset_type: string;
  manufacturer?: string;
  model?: string;
  location?: string;
  plant_id: string;
  status: string;
  installation_date?: string;
  children?: Asset[];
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
      id={`asset-tabpanel-${index}`}
      aria-labelledby={`asset-tab-${index}`}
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

const Assets: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const queryClient = useQueryClient();

  // Mock data - replace with real API calls
  const { data: assets, isLoading } = useQuery(
    'assets', 
    async () => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return [
        {
          asset_id: 'PLANT_001',
          asset_name: 'Chemical Processing Plant',
          asset_type: 'Plant',
          status: 'Active',
          plant_id: 'PLANT_001',
          location: 'Site A - Building 1',
          children: [
            {
              asset_id: 'AREA_001',
              asset_name: 'Distillation Area',
              asset_type: 'Area',
              status: 'Active',
              plant_id: 'PLANT_001',
              children: [
                {
                  asset_id: 'UNIT_001',
                  asset_name: 'Distillation Column T-101',
                  asset_type: 'Equipment',
                  status: 'Active',
                  plant_id: 'PLANT_001',
                  manufacturer: 'ACME Corp',
                  model: 'DC-2000'
                },
                {
                  asset_id: 'UNIT_002',
                  asset_name: 'Heat Exchanger E-101',
                  asset_type: 'Equipment',
                  status: 'Maintenance',
                  plant_id: 'PLANT_001',
                  manufacturer: 'ThermalTech',
                  model: 'HX-500'
                }
              ]
            },
            {
              asset_id: 'AREA_002',
              asset_name: 'Reaction Area',
              asset_type: 'Area',
              status: 'Active',
              plant_id: 'PLANT_001',
              children: [
                {
                  asset_id: 'UNIT_003',
                  asset_name: 'Reactor R-201',
                  asset_type: 'Equipment',
                  status: 'Active',
                  plant_id: 'PLANT_001',
                  manufacturer: 'ReactorWorks',
                  model: 'RW-1500'
                }
              ]
            }
          ]
        },
        {
          asset_id: 'PLANT_002',
          asset_name: 'Water Treatment Plant',
          asset_type: 'Plant',
          status: 'Active',
          plant_id: 'PLANT_002',
          location: 'Site B - Building 2',
          children: [
            {
              asset_id: 'AREA_003',
              asset_name: 'Primary Treatment',
              asset_type: 'Area',
              status: 'Active',
              plant_id: 'PLANT_002',
              children: [
                {
                  asset_id: 'UNIT_004',
                  asset_name: 'Primary Clarifier PC-201',
                  asset_type: 'Equipment',
                  status: 'Active',
                  plant_id: 'PLANT_002',
                  manufacturer: 'WaterTech',
                  model: 'PC-1000'
                }
              ]
            }
          ]
        }
      ];
    },
    { refetchInterval: 30000 }
  );

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleOpenDialog = (mode: 'create' | 'edit', asset?: Asset) => {
    setDialogMode(mode);
    setSelectedAsset(asset || null);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedAsset(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'success';
      case 'Maintenance': return 'warning';
      case 'Offline': return 'error';
      default: return 'default';
    }
  };

  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'Plant': return <FactoryIcon />;
      case 'Area': return <BuildIcon />;
      case 'Equipment': return <SettingsIcon />;
      default: return <MemoryIcon />;
    }
  };

  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const handleToggleExpand = (assetId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(assetId)) {
      newExpanded.delete(assetId);
    } else {
      newExpanded.add(assetId);
    }
    setExpandedItems(newExpanded);
  };

  const renderTreeItem = (asset: Asset, depth: number = 0) => (
    <React.Fragment key={asset.asset_id}>
      <ListItem 
        sx={{ 
          pl: depth * 2,
          cursor: 'pointer',
          '&:hover': { bgcolor: 'action.hover' }
        }}
        onClick={() => setSelectedAsset(asset)}
      >
        <ListItemButton sx={{ p: 0, minWidth: 24 }}>
          {asset.children && asset.children.length > 0 ? (
            <IconButton 
              size="small" 
              onClick={(e) => {
                e.stopPropagation();
                handleToggleExpand(asset.asset_id);
              }}
            >
              {expandedItems.has(asset.asset_id) ? <ExpandMoreIcon /> : <ChevronRightIcon />}
            </IconButton>
          ) : (
            <Box sx={{ width: 24 }} />
          )}
        </ListItemButton>
        <ListItemIcon sx={{ minWidth: 32 }}>
          {getAssetIcon(asset.asset_type)}
        </ListItemIcon>
        <ListItemText 
          primary={asset.asset_name}
          secondary={asset.asset_id}
        />
        <Chip 
          label={asset.status}
          color={getStatusColor(asset.status) as any}
          size="small"
        />
      </ListItem>
      {asset.children && expandedItems.has(asset.asset_id) && (
        <Collapse in={expandedItems.has(asset.asset_id)} timeout="auto" unmountOnExit>
          {asset.children.map(child => renderTreeItem(child, depth + 1))}
        </Collapse>
      )}
    </React.Fragment>
  );

  const flattenAssets = (assets: Asset[]): Asset[] => {
    const flattened: Asset[] = [];
    const flatten = (asset: Asset) => {
      flattened.push(asset);
      if (asset.children) {
        asset.children.forEach(flatten);
      }
    };
    assets?.forEach(flatten);
    return flattened;
  };

  const handleExportAssets = () => {
    console.log('Export button clicked'); // Debug log
    
    const flattenedAssets = flattenAssets(assets || []);
    console.log('Flattened assets:', flattenedAssets); // Debug log
    
    const exportData = {
      exportTimestamp: new Date().toISOString(),
      totalAssets: flattenedAssets.length,
      assets: flattenedAssets.map(asset => ({
        asset_id: asset.asset_id,
        asset_name: asset.asset_name,
        description: asset.description,
        asset_type: asset.asset_type,
        manufacturer: asset.manufacturer,
        model: asset.model,
        location: asset.location,
        plant_id: asset.plant_id,
        status: asset.status,
        installation_date: asset.installation_date
      }))
    };

    console.log('Export data prepared:', exportData); // Debug log

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `assets_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    console.log('File download triggered'); // Debug log
    
    setSnackbar({ 
      open: true, 
      message: `Successfully exported ${flattenedAssets.length} assets`, 
      severity: 'success' 
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleImportAssets = () => {
    if (!selectedFile) {
      setSnackbar({ 
        open: true, 
        message: 'Please select a file to import', 
        severity: 'error' 
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importData = JSON.parse(e.target?.result as string);
        
        if (!importData.assets || !Array.isArray(importData.assets)) {
          throw new Error('Invalid file format: missing assets array');
        }

        // Validate asset structure
        const requiredFields = ['asset_id', 'asset_name', 'asset_type', 'plant_id', 'status'];
        const invalidAssets = importData.assets.filter((asset: any) => 
          !requiredFields.every(field => asset.hasOwnProperty(field))
        );

        if (invalidAssets.length > 0) {
          throw new Error(`Invalid asset format: missing required fields in ${invalidAssets.length} assets`);
        }

        // In a real implementation, you would send this data to your API
        console.log('Import data:', importData);
        
        setSnackbar({ 
          open: true, 
          message: `Successfully imported ${importData.assets.length} assets (mock implementation)`, 
          severity: 'success' 
        });
        
        setImportDialogOpen(false);
        setSelectedFile(null);
        
        // Refresh the asset data
        queryClient.invalidateQueries('assets');
        
      } catch (error) {
        setSnackbar({ 
          open: true, 
          message: `Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`, 
          severity: 'error' 
        });
      }
    };
    
    reader.readAsText(selectedFile);
  };

  const filteredAssets = flattenAssets(assets || []).filter(asset => {
    const matchesSearch = asset.asset_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         asset.asset_id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || asset.status === filterStatus;
    const matchesType = filterType === 'all' || asset.asset_type === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Asset Management</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button 
            variant="outlined" 
            startIcon={<UploadIcon />}
            onClick={() => {
              console.log('Import button clicked'); // Debug log
              setImportDialogOpen(true);
            }}
          >
            Import Assets
          </Button>
          <Button 
            variant="outlined" 
            startIcon={<DownloadIcon />}
            onClick={handleExportAssets}
          >
            Export Assets
          </Button>
          <Button 
            variant="contained" 
            startIcon={<RefreshIcon />}
            onClick={() => queryClient.invalidateQueries('assets')}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      <Paper sx={{ width: '100%', typography: 'body1' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Hierarchy View" />
            <Tab label="List View" />
            <Tab label="Asset Details" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Asset Hierarchy Tree
                  </Typography>
                  {isLoading ? (
                    <Typography>Loading asset hierarchy...</Typography>
                  ) : (
                    <List
                      sx={{ height: 400, flexGrow: 1, maxWidth: 400, overflowY: 'auto' }}
                    >
                      {assets?.map(asset => renderTreeItem(asset))}
                    </List>
                  )}
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Asset Details
                  </Typography>
                  {selectedAsset ? (
                    <Box>
                      <Typography variant="body2" color="text.secondary">Asset ID</Typography>
                      <Typography variant="body1" gutterBottom>{selectedAsset.asset_id}</Typography>
                      
                      <Typography variant="body2" color="text.secondary">Name</Typography>
                      <Typography variant="body1" gutterBottom>{selectedAsset.asset_name}</Typography>
                      
                      <Typography variant="body2" color="text.secondary">Type</Typography>
                      <Typography variant="body1" gutterBottom>{selectedAsset.asset_type}</Typography>
                      
                      <Typography variant="body2" color="text.secondary">Status</Typography>
                      <Chip 
                        label={selectedAsset.status} 
                        color={getStatusColor(selectedAsset.status) as any}
                        sx={{ mb: 2 }}
                      />
                      
                      {selectedAsset.manufacturer && (
                        <>
                          <Typography variant="body2" color="text.secondary">Manufacturer</Typography>
                          <Typography variant="body1" gutterBottom>{selectedAsset.manufacturer}</Typography>
                        </>
                      )}
                      
                      {selectedAsset.model && (
                        <>
                          <Typography variant="body2" color="text.secondary">Model</Typography>
                          <Typography variant="body1" gutterBottom>{selectedAsset.model}</Typography>
                        </>
                      )}
                      
                      <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                        <Button 
                          variant="outlined" 
                          size="small"
                          startIcon={<EditIcon />}
                          onClick={() => handleOpenDialog('edit', selectedAsset)}
                        >
                          Edit
                        </Button>
                        <Button 
                          variant="outlined" 
                          size="small" 
                          color="error"
                          startIcon={<DeleteIcon />}
                        >
                          Delete
                        </Button>
                      </Box>
                    </Box>
                  ) : (
                    <Typography color="text.secondary">
                      Select an asset from the tree to view details
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Box sx={{ mb: 3, display: 'flex', gap: 2, alignItems: 'center' }}>
            <TextField
              label="Search Assets"
              variant="outlined"
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            />
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={filterStatus}
                label="Status"
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Maintenance">Maintenance</MenuItem>
                <MenuItem value="Offline">Offline</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={filterType}
                label="Type"
                onChange={(e) => setFilterType(e.target.value)}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="Plant">Plant</MenuItem>
                <MenuItem value="Area">Area</MenuItem>
                <MenuItem value="Equipment">Equipment</MenuItem>
              </Select>
            </FormControl>
          </Box>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Asset ID</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Manufacturer</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredAssets.map((asset) => (
                  <TableRow key={asset.asset_id} hover>
                    <TableCell>{asset.asset_id}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        {getAssetIcon(asset.asset_type)}
                        <Typography sx={{ ml: 1 }}>{asset.asset_name}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>{asset.asset_type}</TableCell>
                    <TableCell>
                      <Chip 
                        label={asset.status} 
                        color={getStatusColor(asset.status) as any}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{asset.location || '-'}</TableCell>
                    <TableCell>{asset.manufacturer || '-'}</TableCell>
                    <TableCell>
                      <IconButton 
                        size="small"
                        onClick={() => handleOpenDialog('edit', asset)}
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

        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom>
            Asset Configuration & Specifications
          </Typography>
          <Typography color="text.secondary">
            Advanced asset configuration, specifications, and maintenance schedules will be displayed here.
          </Typography>
        </TabPanel>
      </Paper>

      <Fab
        color="primary"
        aria-label="add"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => handleOpenDialog('create')}
      >
        <AddIcon />
      </Fab>

      {/* Create/Edit Asset Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {dialogMode === 'create' ? 'Create New Asset' : 'Edit Asset'}
        </DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            Asset creation and editing form will be implemented here with fields for:
            asset ID, name, type, manufacturer, model, location, specifications, etc.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button variant="contained">
            {dialogMode === 'create' ? 'Create' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Assets Dialog */}
      <Dialog open={importDialogOpen} onClose={() => setImportDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Import Assets</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Select a JSON file containing asset data to import. The file should contain an array of assets with the following required fields:
            </Typography>
            <Box component="ul" sx={{ mt: 1, mb: 2, ml: 2 }}>
              <Typography component="li" variant="body2">asset_id</Typography>
              <Typography component="li" variant="body2">asset_name</Typography>
              <Typography component="li" variant="body2">asset_type</Typography>
              <Typography component="li" variant="body2">plant_id</Typography>
              <Typography component="li" variant="body2">status</Typography>
            </Box>
            <input
              accept="application/json,.json"
              style={{ display: 'none' }}
              id="asset-file-upload"
              type="file"
              onChange={handleFileUpload}
            />
            <label htmlFor="asset-file-upload">
              <Button variant="outlined" component="span" startIcon={<UploadIcon />}>
                Choose File
              </Button>
            </label>
            {selectedFile && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Selected: {selectedFile.name}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setImportDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={handleImportAssets}
            disabled={!selectedFile}
          >
            Import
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

export default Assets;