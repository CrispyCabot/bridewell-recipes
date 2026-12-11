import type { PhotoUpload, PhotoUploads } from '@br/shared';
import { api } from '../api/client.js';
import { resizePhoto } from './resize.js';

async function post(target: PhotoUpload, blob: Blob): Promise<void> {
  const form = new FormData();
  for (const [k, v] of Object.entries(target.fields)) form.append(k, v);
  form.append('file', blob);
  const res = await fetch(target.url, { method: 'POST', body: form });
  if (!res.ok) throw new Error('The photo did not upload. Please try again.');
}

export async function uploadPhoto(file: File): Promise<{ key: string; preview: string }> {
  const { full, thumb } = await resizePhoto(file);
  const uploads = await api<PhotoUploads>('/photos', { method: 'POST' });
  await Promise.all([post(uploads.full, full), post(uploads.thumb, thumb)]);
  return { key: uploads.key, preview: URL.createObjectURL(thumb) };
}
