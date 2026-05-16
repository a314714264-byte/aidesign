import client from './client';
import type { User, CreditLog, PaginatedResponse, PaginationParams } from '@/types';

/** 获取用户信息 */
export async function getProfile() {
  const res = await client.get<User>('/user/profile');
  return res.data;
}

/** 更新用户信息 */
export async function updateProfile(data: Partial<Pick<User, 'username' | 'avatar_url'>>) {
  const res = await client.put<User>('/user/profile', data);
  return res.data;
}

/** 修改密码 */
export async function changePassword(data: { old_password: string; new_password: string }) {
  const res = await client.put<{ message: string }>('/user/password', data);
  return res.data;
}

/** 获取积分余额 */
export async function getCredits() {
  const res = await client.get<{ credits: number }>('/user/credits');
  return res.data;
}

/** 获取积分明细 */
export async function getCreditLogs(params?: PaginationParams) {
  const res = await client.get<PaginatedResponse<CreditLog>>('/user/credit-logs', { params });
  return res.data;
}
