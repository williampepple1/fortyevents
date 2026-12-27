export function mediaUrl(path: string) {
  if (!path || /^https:\/\//.test(path)) return path;
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || process.env.MEDIA_BASE_URL || '').replace(/\/$/, '');
  if (!base) return path;
  return path.startsWith('/') ? `${base}${path}` : `${base}/${path}`;
}
