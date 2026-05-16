import client from './client';
import type {
  GenerateImageRequest,
  GenerateVideoRequest,
  GenerationTask,
  PaginatedResponse,
  PaginationParams,
} from '@/types';

/** 提交图片生成任务 */
export async function generateImage(data: GenerateImageRequest) {
  const res = await client.post<GenerationTask>('/generate/image', data);
  return res.data;
}

/** 提交视频生成任务 */
export async function generateVideo(data: GenerateVideoRequest) {
  const res = await client.post<GenerationTask>('/generate/video', data);
  return res.data;
}

/** 查询任务状态 */
export async function getTaskStatus(taskId: string) {
  const res = await client.get<GenerationTask>(`/generate/tasks/${taskId}`);
  return res.data;
}

/** 获取生成历史 */
export async function getHistory(
  params?: PaginationParams & { type?: 'image' | 'video'; status?: string },
) {
  const res = await client.get<PaginatedResponse<GenerationTask>>('/generate/history', {
    params,
  });
  return res.data;
}

/** 删除生成记录 */
export async function deleteGeneration(generationId: string) {
  const res = await client.delete<{ message: string }>(`/generate/${generationId}`);
  return res.data;
}
