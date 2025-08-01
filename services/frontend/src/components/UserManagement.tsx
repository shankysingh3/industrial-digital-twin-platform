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
  Tooltip,
  Avatar,
  Pagination,
  InputAdornment,
  CircularProgress,
  Menu,
  ListItemIcon,
  ListItemText,
  Divider
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Lock as LockIcon,
  LockOpen as UnlockIcon,
  VpnKey as PasswordIcon,
  Search as SearchIcon,
  Upload as UploadIcon,
  Download as DownloadIcon,
  FilterList as FilterIcon,
  Person as PersonIcon,
  MoreVert as MoreVertIcon,
  Refresh as RefreshIcon,
  PersonAdd as PersonAddIcon
} from '@mui/icons-material';
import { usersApi, UserSummary, UserStats, UserCreate, UserUpdate } from '../utils/configurationApi';

interface UserManagementProps {
  onUserChange?: () => void;
}

const UserManagement: React.FC<UserManagementProps> = ({ onUserChange }) => {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [activeOnlyFilter, setActiveOnlyFilter] = useState(true);
  
  // Dialog states
  const [createUserDialog, setCreateUserDialog] = useState(false);
  const [editUserDialog, setEditUserDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserSummary | null>(null);
  const [passwordResetDialog, setPasswordResetDialog] = useState(false);
  const [importDialog, setImportDialog] = useState(false);
  
  // Form states
  const [userForm, setUserForm] = useState<UserCreate | UserUpdate>({
    username: '',
    email: '',
    full_name: '',
    role: '',
    department: '',
    phone: '',
    active: true,
    password: ''
  });
  const [newPassword, setNewPassword] = useState('');
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  
  // Menu state
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuUser, setMenuUser] = useState<UserSummary | null>(null);
  
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' as 'success' | 'error' | 'warning' | 'info' 
  });

  const USERS_PER_PAGE = 10;

  useEffect(() => {
    loadUsers();
    loadUserStats();
    loadAvailableOptions();
  }, [page, searchTerm, roleFilter, departmentFilter, activeOnlyFilter]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await usersApi.getUsers({
        skip: (page - 1) * USERS_PER_PAGE,
        limit: USERS_PER_PAGE,
        search: searchTerm || undefined,
        role: roleFilter || undefined,
        department: departmentFilter || undefined,
        active_only: activeOnlyFilter
      });
      
      setUsers(response.items);
      setTotalUsers(response.total);
    } catch (error) {
      console.error('Failed to load users:', error);
      setSnackbar({ open: true, message: 'Failed to load users', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadUserStats = async () => {
    try {
      const stats = await usersApi.getUserStats();
      setUserStats(stats);
    } catch (error) {
      console.error('Failed to load user stats:', error);
    }
  };

  const loadAvailableOptions = async () => {
    try {
      const [roles, departments] = await Promise.all([
        usersApi.getAvailableRoles(),
        usersApi.getDepartments()
      ]);
      setAvailableRoles(roles);
      setAvailableDepartments(departments);
    } catch (error) {
      console.error('Failed to load options:', error);
    }
  };

  const handleCreateUser = async () => {
    try {
      if ('password' in userForm && userForm.password) {
        await usersApi.createUser(userForm as UserCreate);
        setSnackbar({ open: true, message: 'User created successfully', severity: 'success' });
        setCreateUserDialog(false);
        resetForm();
        loadUsers();
        loadUserStats();
        onUserChange?.();
      }
    } catch (error: any) {
      setSnackbar({ 
        open: true, 
        message: error.response?.data?.detail || 'Failed to create user', 
        severity: 'error' 
      });
    }
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    
    try {
      await usersApi.updateUser(selectedUser.user_id, userForm);
      setSnackbar({ open: true, message: 'User updated successfully', severity: 'success' });
      setEditUserDialog(false);
      resetForm();
      loadUsers();
      onUserChange?.();
    } catch (error: any) {
      setSnackbar({ 
        open: true, 
        message: error.response?.data?.detail || 'Failed to update user', 
        severity: 'error' 
      });
    }
  };

  const handleDeleteUser = async (user: UserSummary) => {
    if (!window.confirm(`Are you sure you want to deactivate user "${user.username}"?`)) {
      return;
    }
    
    try {
      await usersApi.deleteUser(user.user_id);
      setSnackbar({ open: true, message: 'User deactivated successfully', severity: 'success' });
      loadUsers();
      loadUserStats();
      onUserChange?.();
    } catch (error: any) {
      setSnackbar({ 
        open: true, 
        message: error.response?.data?.detail || 'Failed to deactivate user', 
        severity: 'error' 
      });
    }
  };

  const handleActivateUser = async (user: UserSummary) => {
    try {
      await usersApi.activateUser(user.user_id);
      setSnackbar({ open: true, message: 'User activated successfully', severity: 'success' });
      loadUsers();
      loadUserStats();
      onUserChange?.();
    } catch (error: any) {
      setSnackbar({ 
        open: true, 
        message: error.response?.data?.detail || 'Failed to activate user', 
        severity: 'error' 
      });
    }
  };

  const handleUnlockUser = async (user: UserSummary) => {
    try {
      await usersApi.unlockUser(user.user_id);
      setSnackbar({ open: true, message: 'User unlocked successfully', severity: 'success' });
      loadUsers();
      onUserChange?.();
    } catch (error: any) {
      setSnackbar({ 
        open: true, 
        message: error.response?.data?.detail || 'Failed to unlock user', 
        severity: 'error' 
      });
    }
  };

  const handleResetPassword = async () => {
    if (!selectedUser || !newPassword) return;
    
    try {
      await usersApi.resetUserPassword(selectedUser.user_id, newPassword, true);
      setSnackbar({ open: true, message: 'Password reset successfully', severity: 'success' });
      setPasswordResetDialog(false);
      setNewPassword('');
      setSelectedUser(null);
    } catch (error: any) {
      setSnackbar({ 
        open: true, 
        message: error.response?.data?.detail || 'Failed to reset password', 
        severity: 'error' 
      });
    }
  };

  const handleImportUsers = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    try {
      const result = await usersApi.importUsersFromCsv(file);
      setSnackbar({ 
        open: true, 
        message: `Imported ${result.created_count} users successfully`, 
        severity: 'success' 
      });
      setImportDialog(false);
      loadUsers();
      loadUserStats();
      onUserChange?.();
    } catch (error: any) {
      setSnackbar({ 
        open: true, 
        message: error.response?.data?.detail || 'Failed to import users', 
        severity: 'error' 
      });
    }
  };

  const resetForm = () => {
    setUserForm({
      username: '',
      email: '',
      full_name: '',
      role: '',
      department: '',
      phone: '',
      active: true,
      password: ''
    });
  };

  const openEditDialog = (user: UserSummary) => {
    setSelectedUser(user);
    setUserForm({
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      department: user.department || '',
      active: user.active
    });
    setEditUserDialog(true);
  };

  const openPasswordResetDialog = (user: UserSummary) => {
    setSelectedUser(user);
    setPasswordResetDialog(true);
    setMenuAnchor(null);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, user: UserSummary) => {
    setMenuAnchor(event.currentTarget);
    setMenuUser(user);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuUser(null);
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'System_Admin': return 'error';
      case 'Plant_Manager': return 'warning';
      case 'Operations_Supervisor': return 'info';
      case 'Maintenance_Technician': return 'success';
      case 'Business_Analyst': return 'secondary';
      case 'Compliance_Officer': return 'primary';
      default: return 'default';
    }
  };

  const formatLastLogin = (lastLogin?: string) => {
    if (!lastLogin) return 'Never';
    const date = new Date(lastLogin);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  return (
    <Box>
      {/* User Statistics Cards */}
      {userStats && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <PersonIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Total Users
                    </Typography>
                    <Typography variant="h4">
                      {userStats.total_users}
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
                  <PersonAddIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Active Users
                    </Typography>
                    <Typography variant="h4">
                      {userStats.active_users}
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
                  <LockIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Locked Users
                    </Typography>
                    <Typography variant="h4">
                      {userStats.locked_users}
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
                  <RefreshIcon sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                  <Box>
                    <Typography color="textSecondary" gutterBottom>
                      Recent Logins (7d)
                    </Typography>
                    <Typography variant="h4">
                      {userStats.recent_logins}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Controls */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 250 }}
        />
        
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Role</InputLabel>
          <Select
            value={roleFilter}
            label="Role"
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <MenuItem value="">All Roles</MenuItem>
            {availableRoles.map((role) => (
              <MenuItem key={role} value={role}>{role.replace('_', ' ')}</MenuItem>
            ))}
          </Select>
        </FormControl>
        
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Department</InputLabel>
          <Select
            value={departmentFilter}
            label="Department"
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <MenuItem value="">All Departments</MenuItem>
            {availableDepartments.map((dept) => (
              <MenuItem key={dept} value={dept}>{dept}</MenuItem>
            ))}
          </Select>
        </FormControl>
        
        <FormControlLabel
          control={
            <Switch
              checked={activeOnlyFilter}
              onChange={(e) => setActiveOnlyFilter(e.target.checked)}
            />
          }
          label="Active Only"
        />
        
        <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<UploadIcon />}
            component="label"
          >
            Import CSV
            <input
              type="file"
              hidden
              accept=".csv"
              onChange={handleImportUsers}
            />
          </Button>
          
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              resetForm();
              setCreateUserDialog(true);
            }}
          >
            Add User
          </Button>
        </Box>
      </Box>

      {/* Users Table */}
      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Last Login</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.user_id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar sx={{ width: 32, height: 32 }}>
                          {user.full_name.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            {user.full_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {user.username} • {user.email}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={user.role.replace('_', ' ')}
                        color={getRoleColor(user.role) as any}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{user.department || 'N/A'}</TableCell>
                    <TableCell>
                      <Chip
                        label={user.active ? 'Active' : 'Inactive'}
                        color={user.active ? 'success' : 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {formatLastLogin(user.last_login)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="More actions">
                        <IconButton
                          onClick={(e) => handleMenuOpen(e, user)}
                          size="small"
                        >
                          <MoreVertIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        {/* Pagination */}
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
          <Pagination
            count={Math.ceil(totalUsers / USERS_PER_PAGE)}
            page={page}
            onChange={(e, newPage) => setPage(newPage)}
            color="primary"
          />
        </Box>
      </Paper>

      {/* User Actions Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => menuUser && openEditDialog(menuUser)}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit User</ListItemText>
        </MenuItem>
        
        <MenuItem onClick={() => menuUser && openPasswordResetDialog(menuUser)}>
          <ListItemIcon>
            <PasswordIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Reset Password</ListItemText>
        </MenuItem>
        
        <Divider />
        
        {menuUser?.active ? (
          <MenuItem onClick={() => menuUser && handleDeleteUser(menuUser)}>
            <ListItemIcon>
              <LockIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Deactivate</ListItemText>
          </MenuItem>
        ) : (
          <MenuItem onClick={() => menuUser && handleActivateUser(menuUser)}>
            <ListItemIcon>
              <UnlockIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Activate</ListItemText>
          </MenuItem>
        )}
        
        <MenuItem onClick={() => menuUser && handleUnlockUser(menuUser)}>
          <ListItemIcon>
            <UnlockIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Unlock Account</ListItemText>
        </MenuItem>
      </Menu>

      {/* Create User Dialog */}
      <Dialog 
        open={createUserDialog} 
        onClose={() => setCreateUserDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Create New User</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Username"
                value={('username' in userForm && userForm.username) || ''}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Full Name"
                value={userForm.full_name}
                onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={('email' in userForm && userForm.email) || ''}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={('password' in userForm && userForm.password) || ''}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Role</InputLabel>
                <Select
                  value={userForm.role}
                  label="Role"
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                >
                  {availableRoles.map((role) => (
                    <MenuItem key={role} value={role}>
                      {role.replace('_', ' ')}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Department"
                value={userForm.department || ''}
                onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone"
                value={userForm.phone || ''}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={userForm.active}
                    onChange={(e) => setUserForm({ ...userForm, active: e.target.checked })}
                  />
                }
                label="Active"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateUserDialog(false)}>Cancel</Button>
          <Button onClick={handleCreateUser} variant="contained">
            Create User
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog 
        open={editUserDialog} 
        onClose={() => setEditUserDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Edit User</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Username"
                value={('username' in userForm && userForm.username) || ''}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Full Name"
                value={userForm.full_name}
                onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={('email' in userForm && userForm.email) || ''}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Role</InputLabel>
                <Select
                  value={userForm.role}
                  label="Role"
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                >
                  {availableRoles.map((role) => (
                    <MenuItem key={role} value={role}>
                      {role.replace('_', ' ')}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Department"
                value={userForm.department || ''}
                onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone"
                value={userForm.phone || ''}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={userForm.active}
                    onChange={(e) => setUserForm({ ...userForm, active: e.target.checked })}
                  />
                }
                label="Active"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditUserDialog(false)}>Cancel</Button>
          <Button onClick={handleUpdateUser} variant="contained">
            Update User
          </Button>
        </DialogActions>
      </Dialog>

      {/* Password Reset Dialog */}
      <Dialog open={passwordResetDialog} onClose={() => setPasswordResetDialog(false)}>
        <DialogTitle>Reset Password</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            Reset password for: <strong>{selectedUser?.full_name}</strong>
          </Typography>
          <TextField
            fullWidth
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            sx={{ mt: 2 }}
            helperText="User will be required to change this password on next login"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordResetDialog(false)}>Cancel</Button>
          <Button onClick={handleResetPassword} variant="contained">
            Reset Password
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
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

export default UserManagement;