import { S3Client } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { MAX_PHOTO_BYTES, thumbKeyOf, type PhotoUpload, type PhotoUploads } from '@br/shared';
import type { Hono } from 'hono';
import type { AuthedEnv } from '../AuthedEnv.js';
import { requireMember } from '../auth.js';
import { newId } from '../crypto.js';
import { env } from '../env.js';

const s3 = new S3Client({});

async function presign(key: string): Promise<PhotoUpload> {
  const post = await createPresignedPost(s3, {
    Bucket: env.photosBucket(),
    Key: key,
    Conditions: [['content-length-range', 1, MAX_PHOTO_BYTES], ['eq', '$Content-Type', 'image/jpeg']],
    Fields: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' },
    Expires: 600,
  });
  return { url: post.url, fields: post.fields };
}

export function registerPhotoRoutes(app: Hono<AuthedEnv>): void {
  app.post('/photos', requireMember, async (c) => {
    const key = `photos/${newId()}.jpg`;
    const uploads: PhotoUploads = { key, full: await presign(key), thumb: await presign(thumbKeyOf(key)) };
    return c.json(uploads);
  });
}
