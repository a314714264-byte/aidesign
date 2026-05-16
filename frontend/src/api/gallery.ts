import client from './client';
import type { GalleryItem } from '@/types';

export async function getCreationDetail(generationId: string): Promise<GalleryItem> {
  const res = await client.get(`/gallery/${generationId}`);
  return res.data;
}