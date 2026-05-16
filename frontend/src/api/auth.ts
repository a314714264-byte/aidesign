import client from './client';
import type { LoginRequest, RegisterRequest, AuthResponse, RefreshTokenRequest } from '@/types';

/** 用户登录 */
export async function login(data: LoginRequest) {
  const res = await client.post<AuthResponse>('/auth/login', data);
  return res.data;
}

/** 管理员登录 */
export async function adminLogin(data: LoginRequest) {
  const res = await client.post<AuthResponse>('/auth/admin-login', data);
  return res.data;
}

/** 用户注册 */
export async function register(data: RegisterRequest) {
  const res = await client.post<AuthResponse>('/auth/register', data);
  return res.data;
}

/** 刷新 token */
export async function refreshToken(data: RefreshTokenRequest) {
  const res = await client.post<AuthResponse>('/auth/refresh-token', data);
  return res.data;
}

/** 退出登录 */
export async function logout() {
  try {
    await client.post('/auth/logout');
  } finally {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }
}
