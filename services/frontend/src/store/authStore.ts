import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';
import toast from 'react-hot-toast';

interface User {
  user_id: string;
  username: string;
  email: string;
  role: string;
  tenant_id: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (username: string, password: string) => {
        set({ isLoading: true });
        
        // Mock authentication for demo - replace with real API when backend is working
        const mockUsers: Record<string, any> = {
          'admin': {
            password: 'admin123',
            user: {
              user_id: 'admin001',
              username: 'admin',
              email: 'admin@digitaltwin.com',
              role: 'System_Admin',
              tenant_id: 'default'
            }
          },
          'plant_manager': {
            password: 'plant123',
            user: {
              user_id: 'plant001',
              username: 'plant_manager',
              email: 'plant@digitaltwin.com',
              role: 'Plant_Manager',
              tenant_id: 'default'
            }
          },
          'operations': {
            password: 'ops123',
            user: {
              user_id: 'ops001',
              username: 'operations',
              email: 'ops@digitaltwin.com',
              role: 'Operations_Supervisor',
              tenant_id: 'default'
            }
          }
        };

        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const mockUser = mockUsers[username];
        if (!mockUser || mockUser.password !== password) {
          toast.error('Invalid username or password');
          set({ isLoading: false });
          return false;
        }

        // Generate mock token
        const mockToken = `mock-token-${Date.now()}`;
        
        set({
          token: mockToken,
          user: mockUser.user,
          isAuthenticated: true,
          isLoading: false,
        });

        toast.success(`Welcome, ${mockUser.user.username}!`);
        return true;
      },

      logout: async () => {
        try {
          await axios.post('/api/auth/logout');
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          // Clear authentication regardless of API response
          delete axios.defaults.headers.common['Authorization'];
          
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
          
          toast.success('Successfully logged out');
        }
      },

      setUser: (user: User) => {
        set({ user });
      },

      clearAuth: () => {
        delete axios.defaults.headers.common['Authorization'];
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },
    }),
    {
      name: 'digital-twin-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // Set axios header if token exists
        if (state?.token) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${state.token}`;
        }
      },
    }
  )
);

// Axios interceptor for handling token expiration
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const { clearAuth } = useAuthStore.getState();
      clearAuth();
      toast.error('Session expired. Please login again.');
    }
    return Promise.reject(error);
  }
);