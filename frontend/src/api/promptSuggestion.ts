import client from './client';

export interface PromptSuggestionPublic {
  id: string;
  title: string;
  prompt: string;
  type: string;
}

export async function getPromptSuggestions(type: 'image' | 'video' = 'image') {
  const res = await client.get<PromptSuggestionPublic[]>('/prompt-suggestions', { params: { type } });
  return res.data;
}
