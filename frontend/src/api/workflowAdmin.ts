import client from './client';
import type { PaginatedResponse, WorkflowTemplate, SystemConfig, ComfyUIStatus } from '@/types';

export const workflowAdminApi = {
  listWorkflows: async (page = 1, pageSize = 20) => {
    const res = await client.get<PaginatedResponse<WorkflowTemplate & { creator_name?: string }>>('/admin/workflows', { params: { page, page_size: pageSize } });
    return res.data;
  },

  updateWorkflowStatus: async (id: string, status: string) => {
    const res = await client.put(`/admin/workflows/${id}/status`, { status });
    return res.data;
  },

  deleteWorkflow: async (id: string) => {
    const res = await client.delete(`/admin/workflows/${id}`);
    return res.data;
  },

  updateWorkflowPricing: async (id: string, creditsPerRun: number) => {
    const res = await client.put(`/admin/workflows/${id}/pricing`, { credits_per_run: creditsPerRun });
    return res.data;
  },

  grantWorkflow: async (workflowId: string, userId: string) => {
    const res = await client.post(`/admin/workflows/${workflowId}/grant`, { user_id: userId });
    return res.data;
  },

  revokeWorkflow: async (workflowId: string, userId: string) => {
    const res = await client.delete(`/admin/workflows/${workflowId}/grant/${userId}`);
    return res.data;
  },

  getWorkflowUsers: async (workflowId: string) => {
    const res = await client.get<{ items: Array<{ permission_id: string; user_id: string; email: string; nickname: string; granted_at: string }> }>(`/admin/workflows/${workflowId}/users`);
    return res.data;
  },

  getUserWorkflows: async (userId: string) => {
    const res = await client.get<{ items: Array<{ permission_id: string; workflow_id: string; name: string; description: string; status: string; granted_at: string }> }>(`/admin/users/${userId}/workflows`);
    return res.data;
  },

  getComfyUIStatus: async () => {
    const res = await client.get<{ status: string; data?: Record<string, unknown>; error?: string }>('/admin/comfyui/status');
    return res.data;
  },

  getConfig: async (key: string) => {
    const res = await client.get<SystemConfig>(`/admin/config/${key}`);
    return res.data;
  },

  setConfig: async (key: string, value: string) => {
    const res = await client.put(`/admin/config/${key}`, { value });
    return res.data;
  },
};
