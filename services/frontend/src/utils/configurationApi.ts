import axios from 'axios';

const API_BASE_URL = 'http://localhost:8006/api/v1';

// Create axios instance
const configApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Types
export interface HierarchyDefinition {
  id: number;
  tenant_id: string;
  level_number: number;
  level_name: string;
  level_code: string;
  level_description: string;
  is_required: boolean;
  parent_level?: number;
  icon_name?: string;
  validation_rules?: any;
  created_at: string;
  updated_at: string;
}

export interface MetricDefinition {
  metric_id: number;
  metric_code: string;
  metric_name: string;
  metric_description?: string;
  metric_category: string;
  unit: string;
  data_type: string;
  industry_type?: string;
  use_case?: string;
  calculation_method?: string;
  aggregation_method: string;
  normal_range_min?: number;
  normal_range_max?: number;
  threshold_warning_min?: number;
  threshold_warning_max?: number;
  threshold_critical_min?: number;
  threshold_critical_max?: number;
  is_active: boolean;
  tags?: any;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export interface RuleTemplate {
  template_id: number;
  template_name: string;
  template_code: string;
  template_category: string;
  template_description?: string;
  industry_type?: string;
  use_case?: string;
  rule_type: string;
  condition_logic: any;
  action_logic: any;
  severity_level: string;
  priority: number;
  escalation_rules?: any;
  notification_template?: any;
  documentation?: string;
  tags?: any;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface User {
  user_id: string;
  username: string;
  email: string;
  full_name: string;
  role: string;
  department?: string;
  phone?: string;
  active: boolean;
  last_login?: string;
  failed_login_attempts: number;
  locked_until?: string;
  password_changed_at: string;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
  tenant_id: string;
}

export interface UserSummary {
  user_id: string;
  username: string;
  email: string;
  full_name: string;
  role: string;
  department?: string;
  active: boolean;
  last_login?: string;
  created_at: string;
  tenant_id: string;
}

export interface UserCreate {
  username: string;
  email: string;
  full_name: string;
  password: string;
  role: string;
  department?: string;
  phone?: string;
  active?: boolean;
  tenant_id?: string;
  must_change_password?: boolean;
}

export interface UserUpdate {
  username?: string;
  email?: string;
  full_name?: string;
  role?: string;
  department?: string;
  phone?: string;
  active?: boolean;
}

export interface UserStats {
  total_users: number;
  active_users: number;
  inactive_users: number;
  locked_users: number;
  users_by_role: Record<string, number>;
  users_by_department: Record<string, number>;
  recent_logins: number;
}

// Hierarchy API
export const hierarchyApi = {
  getHierarchyDefinitions: async (tenantId: string = 'default') => {
    const response = await configApi.get(`/hierarchy?tenant_id=${tenantId}`);
    return response.data;
  },

  getHierarchyTemplate: async (templateName: string, tenantId: string = 'default') => {
    const response = await configApi.get(`/hierarchy/templates/${templateName}?tenant_id=${tenantId}`);
    return response.data;
  },

  createHierarchyDefinition: async (data: Omit<HierarchyDefinition, 'id' | 'created_at' | 'updated_at'>) => {
    const response = await configApi.post('/hierarchy', data);
    return response.data;
  },

  updateHierarchyDefinition: async (id: number, data: Partial<HierarchyDefinition>) => {
    const response = await configApi.put(`/hierarchy/${id}`, data);
    return response.data;
  },

  deleteHierarchyDefinition: async (id: number) => {
    const response = await configApi.delete(`/hierarchy/${id}`);
    return response.data;
  },

  bulkCreateHierarchyDefinitions: async (data: Omit<HierarchyDefinition, 'id' | 'created_at' | 'updated_at'>[]) => {
    const response = await configApi.post('/hierarchy/bulk', data);
    return response.data;
  },
};

// Metrics API
export const metricsApi = {
  getMetricDefinitions: async (filters?: {
    industry_type?: string;
    use_case?: string;
    category?: string;
    active_only?: boolean;
  }) => {
    const params = new URLSearchParams();
    if (filters?.industry_type) params.append('industry_type', filters.industry_type);
    if (filters?.use_case) params.append('use_case', filters.use_case);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.active_only !== undefined) params.append('active_only', filters.active_only.toString());
    
    const response = await configApi.get(`/metrics?${params.toString()}`);
    return response.data;
  },

  getMetricDefinition: async (id: number) => {
    const response = await configApi.get(`/metrics/${id}`);
    return response.data;
  },

  createMetricDefinition: async (data: Omit<MetricDefinition, 'metric_id' | 'created_at' | 'updated_at'>) => {
    const response = await configApi.post('/metrics', data);
    return response.data;
  },

  updateMetricDefinition: async (id: number, data: Partial<MetricDefinition>) => {
    const response = await configApi.put(`/metrics/${id}`, data);
    return response.data;
  },

  deleteMetricDefinition: async (id: number) => {
    const response = await configApi.delete(`/metrics/${id}`);
    return response.data;
  },

  getMetricCategories: async () => {
    const response = await configApi.get('/metrics/categories');
    return response.data;
  },

  getIndustryTypes: async () => {
    const response = await configApi.get('/metrics/industry-types');
    return response.data;
  },

  getUseCases: async () => {
    const response = await configApi.get('/metrics/use-cases');
    return response.data;
  },
};

// Rules API
export const rulesApi = {
  getRuleTemplates: async (filters?: {
    industry_type?: string;
    use_case?: string;
    category?: string;
    rule_type?: string;
    active_only?: boolean;
  }) => {
    const params = new URLSearchParams();
    if (filters?.industry_type) params.append('industry_type', filters.industry_type);
    if (filters?.use_case) params.append('use_case', filters.use_case);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.rule_type) params.append('rule_type', filters.rule_type);
    if (filters?.active_only !== undefined) params.append('active_only', filters.active_only.toString());
    
    const response = await configApi.get(`/rules/templates?${params.toString()}`);
    return response.data;
  },

  getRuleTemplate: async (id: number) => {
    const response = await configApi.get(`/rules/templates/${id}`);
    return response.data;
  },

  createRuleTemplate: async (data: Omit<RuleTemplate, 'template_id' | 'created_at' | 'updated_at'>) => {
    const response = await configApi.post('/rules/templates', data);
    return response.data;
  },

  updateRuleTemplate: async (id: number, data: Partial<RuleTemplate>) => {
    const response = await configApi.put(`/rules/templates/${id}`, data);
    return response.data;
  },

  deleteRuleTemplate: async (id: number) => {
    const response = await configApi.delete(`/rules/templates/${id}`);
    return response.data;
  },

  getTemplateCategories: async () => {
    const response = await configApi.get('/rules/templates/categories');
    return response.data;
  },

  getRuleTypes: async () => {
    const response = await configApi.get('/rules/templates/rule-types');
    return response.data;
  },
};

// Users API
export const usersApi = {
  getUsers: async (filters?: {
    tenant_id?: string;
    role?: string;
    department?: string;
    active_only?: boolean;
    search?: string;
    skip?: number;
    limit?: number;
  }) => {
    const params = new URLSearchParams();
    if (filters?.tenant_id) params.append('tenant_id', filters.tenant_id);
    if (filters?.role) params.append('role', filters.role);
    if (filters?.department) params.append('department', filters.department);
    if (filters?.active_only !== undefined) params.append('active_only', filters.active_only.toString());
    if (filters?.search) params.append('search', filters.search);
    if (filters?.skip !== undefined) params.append('skip', filters.skip.toString());
    if (filters?.limit !== undefined) params.append('limit', filters.limit.toString());
    
    const response = await configApi.get(`/users?${params.toString()}`);
    return response.data;
  },

  getUser: async (userId: string) => {
    const response = await configApi.get(`/users/${userId}`);
    return response.data;
  },

  createUser: async (userData: UserCreate) => {
    const response = await configApi.post('/users', userData);
    return response.data;
  },

  updateUser: async (userId: string, userData: UserUpdate) => {
    const response = await configApi.put(`/users/${userId}`, userData);
    return response.data;
  },

  deleteUser: async (userId: string) => {
    const response = await configApi.delete(`/users/${userId}`);
    return response.data;
  },

  activateUser: async (userId: string) => {
    const response = await configApi.post(`/users/${userId}/activate`);
    return response.data;
  },

  unlockUser: async (userId: string) => {
    const response = await configApi.post(`/users/${userId}/unlock`);
    return response.data;
  },

  resetUserPassword: async (userId: string, newPassword: string, mustChangePassword: boolean = true) => {
    const response = await configApi.post(`/users/${userId}/reset-password`, {
      new_password: newPassword,
      must_change_password: mustChangePassword
    });
    return response.data;
  },

  getUserStats: async (tenantId: string = 'default') => {
    const response = await configApi.get(`/users/stats/summary?tenant_id=${tenantId}`);
    return response.data;
  },

  bulkCreateUsers: async (users: UserCreate[], sendWelcomeEmail: boolean = false) => {
    const response = await configApi.post('/users/bulk', {
      users,
      send_welcome_email: sendWelcomeEmail
    });
    return response.data;
  },

  importUsersFromCsv: async (file: File, tenantId: string = 'default') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('tenant_id', tenantId);
    
    const response = await configApi.post('/users/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getAvailableRoles: async () => {
    const response = await configApi.get('/users/roles');
    return response.data;
  },

  getDepartments: async (tenantId: string = 'default') => {
    const response = await configApi.get(`/users/departments?tenant_id=${tenantId}`);
    return response.data;
  },
};