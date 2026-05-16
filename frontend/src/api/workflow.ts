import client from './client';
import type { PaginatedResponse, WorkflowTemplate, WorkflowRun, ComfyUIStatus } from '@/types';

export const workflowApi = {
  parse: async (workflowJson: Record<string, unknown>) => {
    const res = await client.post('/workflows/parse', { workflow_json: workflowJson });
    return res.data;
  },

  create: async (data: { name: string; description?: string; workflow_json: Record<string, unknown>; form_schema?: unknown[] }) => {
    const res = await client.post<WorkflowTemplate>('/workflows', data);
    return res.data;
  },

  listMy: async (page = 1, pageSize = 20) => {
    const res = await client.get<PaginatedResponse<WorkflowTemplate>>('/workflows', { params: { page, page_size: pageSize } });
    return res.data;
  },

  listAvailable: async (page = 1, pageSize = 20) => {
    const res = await client.get<PaginatedResponse<WorkflowTemplate>>('/workflows/available', { params: { page, page_size: pageSize } });
    return res.data;
  },

  get: async (id: string) => {
    const res = await client.get<WorkflowTemplate>(`/workflows/${id}`);
    return res.data;
  },

  update: async (id: string, data: { name?: string; description?: string; is_public?: boolean }) => {
    const res = await client.put<WorkflowTemplate>(`/workflows/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await client.delete(`/workflows/${id}`);
    return res.data;
  },

  run: async (id: string, inputData: Record<string, unknown>) => {
    const res = await client.post<WorkflowRun>(`/workflows/${id}/run`, { input_data: inputData });
    return res.data;
  },

  getComfyUIStatus: async () => {
    const res = await client.get<ComfyUIStatus>('/workflows/comfyui/status');
    return res.data;
  },
};

export const workflowRunApi = {
  list: async (page = 1, pageSize = 20) => {
    const res = await client.get<PaginatedResponse<WorkflowRun>>('/workflow-runs', { params: { page, page_size: pageSize } });
    return res.data;
  },

  get: async (id: string) => {
    const res = await client.get<WorkflowRun>(`/workflow-runs/${id}`);
    return res.data;
  },

  getStreamTicket: async (runId: string) => {
    const res = await client.post<{ ticket: string }>(`/workflow-runs/${runId}/stream-ticket`);
    return res.data.ticket;
  },

  getStreamUrl: (runId: string, ticket: string) => {
    return `/api/v1/workflow-runs/${runId}/stream?ticket=${ticket}`;
  },
};
