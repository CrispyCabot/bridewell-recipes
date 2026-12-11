import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { thumbKeyOf } from '@br/shared';
import { getBook } from '../db/books.js';
import { listComments } from '../db/comments.js';
import type { CommentItem } from '../db/CommentItem.js';
import { finishExport, getExport } from '../db/exports.js';
import { memberNames } from '../db/members.js';
import { listRecipes } from '../db/recipes.js';
import { env } from '../env.js';
import { orderRecipes } from './order.js';
import { renderBook } from './render.js';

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

export async function runExport(exportId: string): Promise<void> {
  const job = await getExport(exportId);
  if (job === null) return;
  try {
    const book = await getBook(job.bookId);
    if (book === null) throw new Error('book is gone');
    const recipes = orderRecipes(await listRecipes(), book.recipeIds, book.sort);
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
    for (const key of keys) {
      const data = await loadImage(key);
      if (data !== null) images.set(key, data);
    }

    const { pdf, pageCount } = await renderBook({ book, recipes, comments, names, images });
    const pdfKey = `exports/${exportId}.pdf`;
    await s3.send(new PutObjectCommand({ Bucket: env.photosBucket(), Key: pdfKey, Body: pdf, ContentType: 'application/pdf' }));
    await finishExport(exportId, { pdfKey, pageCount });
  } catch (err) {
    console.error('book export failed', err);
    await finishExport(exportId, null);
  }
}
