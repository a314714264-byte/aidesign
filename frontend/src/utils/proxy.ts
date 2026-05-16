function proxyMediaUrl(url: string | undefined | null): string {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  if (url.startsWith('/api/v1/upload/')) return url;
  return `/api/v1/proxy/image?url=${encodeURIComponent(url)}`;
}

export { proxyMediaUrl };
