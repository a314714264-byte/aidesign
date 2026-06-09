import client from './client';
import type {
  DashboardStats,
  AdminUser,
  AdminModel,
  ApiKey,
  PaginatedResponse,
  PaginationParams,
  AdminRechargeRequest,
  CreditLog,
  InviteCode,
} from '@/types';

/** 获取仪表盘统计 */
export async function getDashboardStats() {
  const res = await client.get<DashboardStats>('/admin/dashboard');
  return res.data;
}

/** 获取用户列表 */
export async function getAdminUsers(params?: PaginationParams & { search?: string; status?: string }) {
  const res = await client.get<PaginatedResponse<AdminUser>>('/admin/users', { params });
  return res.data;
}

/** 更新用户信息（状态/角色/用户名/邮箱/密码） */
export async function updateUserStatus(userId: string, data: { status?: string; role?: string; username?: string; email?: string; password?: string }) {
  const res = await client.put<{ message: string }>(`/admin/users/${userId}`, data);
  return res.data;
}

/** 管理员重置用户密码 */
export async function resetUserPassword(userId: string, newPassword: string) {
  const res = await client.post<{ message: string }>(`/admin/users/${userId}/reset-password`, { new_password: newPassword });
  return res.data;
}

/** 删除用户 */
export async function deleteUser(userId: string) {
  const res = await client.delete<{ message: string }>(`/admin/users/${userId}`);
  return res.data;
}

/** 获取管理后台模型列表 */
export async function getAdminModels(params?: PaginationParams & { type?: string }) {
  const res = await client.get<AdminModel[]>('/admin/models', { params });
  return res.data;
}

/** 更新模型 */
export async function updateModelStatus(modelId: string, data: { is_active?: boolean; [key: string]: unknown }) {
  const res = await client.put<AdminModel>(`/admin/models/${modelId}`, data);
  return res.data;
}

/** 创建模型 */
export async function createModel(data: {
  name: string;
  provider: string;
  type: string;
  description?: string;
  base_cost?: number;
  config?: Record<string, unknown>;
  sort_order?: number;
}) {
  const res = await client.post<AdminModel>('/admin/models', data);
  return res.data;
}

/** 获取 API Key 列表 */
export async function getApiKeys(params?: PaginationParams) {
  const res = await client.get<ApiKey[]>('/admin/api-keys', { params });
  return res.data;
}

/** 创建 API Key */
export async function createApiKey(modelId: string, apiKey: string) {
  const res = await client.post<{ message: string }>('/admin/api-keys', { model_id: modelId, api_key: apiKey });
  return res.data;
}

/** 更新 API Key 状态 */
export async function updateApiKeyStatus(keyId: string, isActive: boolean) {
  const res = await client.put<{ message: string }>(`/admin/api-keys/${keyId}/status`, { is_active: isActive });
  return res.data;
}

/** 更新 API Key */
export async function updateApiKey(keyId: string, modelId: string, apiKey: string) {
  const res = await client.put<{ message: string }>(`/admin/api-keys/${keyId}`, { model_id: modelId, api_key: apiKey });
  return res.data;
}

/** 删除 API Key */
export async function deleteApiKey(keyId: string) {
  const res = await client.delete<{ message: string }>(`/admin/api-keys/${keyId}`);
  return res.data;
}

/** 积分管理 - 手动充值 */
export async function rechargeCredits(data: AdminRechargeRequest) {
  const res = await client.post<{ message: string }>('/admin/credits/recharge', data);
  return res.data;
}

/** 获取积分日志（管理后台） */
export async function getAdminCreditLogs(params?: PaginationParams & { user_id?: string }) {
  const res = await client.get<PaginatedResponse<CreditLog>>('/admin/credits/logs', { params });
  return res.data;
}

/** 获取生成任务列表（管理后台） */
export async function getAdminGenerations(params?: PaginationParams & { search?: string; type?: string; status?: string }) {
  const res = await client.get<PaginatedResponse<AdminGeneration>>('/admin/generations', { params });
  return res.data;
}

export interface AdminGeneration {
  id: string;
  user_id: string;
  username: string;
  type: string;
  model_id: string;
  model_name: string;
  prompt: string;
  negative_prompt?: string;
  params: Record<string, unknown>;
  status: string;
  result_url?: string;
  result_urls?: string[];
  error_message?: string;
  cost_credits: number;
  gallery_status?: string;
  created_at: string;
  completed_at?: string;
}

export async function setGalleryStatus(generationId: string, galleryStatus: string | null) {
  const res = await client.put(`/admin/generations/${generationId}/gallery`, { gallery_status: galleryStatus });
  return res.data;
}

export async function batchSetGalleryStatus(ids: string[], galleryStatus: string) {
  const res = await client.put('/admin/generations/batch-gallery', { ids, gallery_status: galleryStatus });
  return res.data;
}

/** 生成邀请码 */
export async function generateInviteCodes(count: number = 1) {
  const res = await client.post<InviteCode[]>('/admin/invite-codes', { count });
  return res.data;
}

/** 获取邀请码列表 */
export async function getInviteCodes(params?: PaginationParams & { status?: string }) {
  const res = await client.get<PaginatedResponse<InviteCode>>('/admin/invite-codes', { params });
  return res.data;
}

// ============ Prompt Suggestions ============

export interface PromptSuggestion {
  id: string;
  title: string;
  prompt: string;
  type: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function getPromptSuggestions(type?: string) {
  const res = await client.get<PromptSuggestion[]>('/admin/prompt-suggestions', { params: type ? { type } : {} });
  return res.data;
}

export async function createPromptSuggestion(data: { title: string; prompt: string; type: string; sort_order?: number; is_active?: boolean }) {
  const res = await client.post<PromptSuggestion>('/admin/prompt-suggestions', data);
  return res.data;
}

export async function updatePromptSuggestion(id: string, data: Partial<{ title: string; prompt: string; type: string; sort_order: number; is_active: boolean }>) {
  const res = await client.put<PromptSuggestion>(`/admin/prompt-suggestions/${id}`, data);
  return res.data;
}

export async function deletePromptSuggestion(id: string) {
  const res = await client.delete<{ message: string }>(`/admin/prompt-suggestions/${id}`);
  return res.data;
}

// ============ Database Backup ============

export async function exportDatabase() {
  const res = await client.get('/admin/database/export', { responseType: 'blob' });
  return res.data;
}

export async function importDatabase(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await client.post<{ message: string }>('/admin/database/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}
