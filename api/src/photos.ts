import { thumbKeyOf, type Photo } from '@br/shared';
import { env } from './env.js';

export function photoOf(key: string | null): Photo | null {
  if (key === null) return null;
  const base = env.photosBaseUrl();
  return { key, url: `${base}/${key}`, thumbUrl: `${base}/${thumbKeyOf(key)}` };
}
