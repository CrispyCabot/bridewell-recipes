import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { thumbKeyOf } from '@br/shared';
import type { BookItem } from '../db/BookItem.js';
import { listComments } from '../db/comments.js';
import type { CommentItem } from '../db/CommentItem.js';
import { memberNames } from '../db/members.js';
import type { RecipeItem } from '../db/RecipeItem.js';
import { env } from '../env.js';
import type { BookContent } from './BookContent.js';

const s3 = new S3Client({});

async function loadImage(key: string): Promise<string | null> {
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: env.photosBucket(), Key: key }));
    const bytes = await res.Body?.transformToByteArray();
    return bytes === undefined ? null : `data:image/jpeg;base64,${Buffer.from(bytes).toString('base64')}`;
  } catch (err) {
    console.error(`could not load photo ${key}`, err);
    return null;
  }
}

const isThumb = (key: string) => key.endsWith('-thumb.jpg');

// thumbnails: previews load the small copy of each photo under the full photo's key, so the layout matches.
export async function loadBookContent(book: BookItem, recipes: RecipeItem[], { thumbnails }: { thumbnails: boolean }): Promise<BookContent> {
  const names = await memberNames();
  const comments = new Map<string, CommentItem[]>();
  if (book.sections.includes('comments')) {
    for (const r of recipes) comments.set(r.id, await listComments(r.id));
  }

  const keys = new Set<string>();
  if (book.coverPhoto !== null) keys.add(book.coverPhoto);
  if (book.sections.includes('photos')) {
    for (const r of recipes) {
      if (r.mainPhoto !== null) keys.add(r.mainPhoto);
      for (const k of r.extraPhotos) keys.add(thumbKeyOf(k));
    }
  }
  const images = new Map<string, string>();
  await Promise.all([...keys].map(async (key) => {
    const data = await loadImage(thumbnails && !isThumb(key) ? thumbKeyOf(key) : key);
    if (data !== null) images.set(key, data);
  }));
  return { book, recipes, comments, names, images };
}
