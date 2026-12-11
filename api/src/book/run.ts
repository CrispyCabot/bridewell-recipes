import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getBook } from '../db/books.js';
import { finishExport, getExport } from '../db/exports.js';
import { listRecipes } from '../db/recipes.js';
import { env } from '../env.js';
import { loadBookContent } from './content.js';
import { orderRecipes } from './order.js';
import { renderBook } from './render.js';

const s3 = new S3Client({});

export async function runExport(exportId: string): Promise<void> {
  const job = await getExport(exportId);
  if (job === null) return;
  try {
    const book = await getBook(job.bookId);
    if (book === null) throw new Error('book is gone');
    const recipes = orderRecipes(await listRecipes(), book.recipeIds, book.sort);
    const { pdf, pageCount } = await renderBook(await loadBookContent(book, recipes, { thumbnails: false }));
    const pdfKey = `exports/${exportId}.pdf`;
    await s3.send(new PutObjectCommand({ Bucket: env.photosBucket(), Key: pdfKey, Body: pdf, ContentType: 'application/pdf' }));
    await finishExport(exportId, { pdfKey, pageCount });
  } catch (err) {
    console.error('book export failed', err);
    await finishExport(exportId, null);
  }
}
