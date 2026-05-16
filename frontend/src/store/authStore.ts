import { create } from 'zustand';
import type { User, LoginRequest, RegisterRequest, AuthResponse } from '@/types';
import * as authApi from '@/api/auth';
import { getCredits } from '@/api/user';

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;

  init: () => void;
  login: (data: LoginRequest) => Promise<void>;
  adminLogin: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  refreshCredits: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,
  loading: false,

  init: () => {
    const token = localStorage.getItem('access_token');
    const refreshTokenValue = localStorage.getItem('refresh_token');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        set({
          token,
          refreshToken: refreshTokenValue,
          user,
          isAuthenticated: true,
        });
      } catch {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
      }
    }
  },

  login: async (data: LoginRequest) => {
    set({ loading: true });
    try {
      const result: AuthResponse = await authApi.login(data);
      localStorage.setItem('access_token', result.access_token);
      localStorage.setItem('refresh_token', result.refresh_token);
      localStorage.setItem('user', JSON.stringify(result.user));
      set({
        token: result.access_token,
        refreshToken: result.refresh_token,
        user: result.user,
        isAuthenticated: true,
        loading: false,
      });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  adminLogin: async (data: LoginRequest) => {
    set({ loading: true });
    try {
      const result: AuthResponse = await authApi.adminLogin(data);
      localStorage.setItem('access_token', result.access_token);
      localStorage.setItem('refresh_token', result.refresh_token);
      localStorage.setItem('user', JSON.stringify(result.user));
      set({
        token: result.access_token,
        refreshToken: result.refresh_token,
        user: result.user,
        isAuthenticated: true,
        loading: false,
      });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  register: async (data: RegisterRequest) => {
    set({ loading: true });
    try {
      const result: AuthResponse = await authApi.register(data);
      localStorage.setItem('access_token', result.access_token);
      localStorage.setItem('refresh_token', result.refresh_token);
      localStorage.setItem('user', JSON.stringify(result.user));
      set({
        token: result.access_token,
        refreshToken: result.refresh_token,
        user: result.user,
        isAuthenticated: true,
        loading: false,
      });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      set({
        token: null,
        refreshToken: null,
        user: null,
        isAuthenticated: false,
      });
    }
  },

  setUser: (user: User) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  refreshCredits: async () => {
    const { user, isAuthenticated } = get();
    if (!isAuthenticated || !user) return;
    try {
      const data = await getCredits();
      const updatedUser = { ...user, credits: data.credits };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      set({ user: updatedUser });
    } catch {
    }
  },
}));
