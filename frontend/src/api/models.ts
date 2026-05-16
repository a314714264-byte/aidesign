import client from './client';
import type { Model, ModelDetail } from '@/types';

export async function getModelList(type?: 'image' | 'video') {
  const res = await client.get<Model[]>('/models/list', {
    params: type ? { type } : undefined,
  });
  return res.data;
}

export async function getModelParams(modelId: string): Promise<ModelDetail> {
  const res = await client.get<ModelDetail>(`/models/${modelId}/params`);
  return res.data;
}