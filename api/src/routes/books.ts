import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BookInputSchema, type BookExport } from '@br/shared';
import type { Hono } from 'hono';
import type { AuthedEnv } from '../AuthedEnv.js';
import { canManage, requireMember } from '../auth.js';
import { deleteBook, getBook, listBooks, putBook } from '../db/books.js';
import type { ExportItem } from '../db/ExportItem.js';
import { createExport, getExport } from '../db/exports.js';
import { memberNames } from '../db/members.js';
import { env } from '../env.js';
import { ApiError, notFound } from '../errors.js';
import { toBook } from '../views.js';

const s3 = new S3Client({});
const lambda = new LambdaClient({});

async function toExport(job: ExportItem): Promise<BookExport> {
  const url = job.pdfKey === null
    ? null
    : await getSignedUrl(s3, new GetObjectCommand({ Bucket: env.photosBucket(), Key: job.pdfKey, ResponseContentDisposition: 'attachment; filename="family-cookbook.pdf"' }), { expiresIn: 3600 });
  return { id: job.id, status: job.status, url, pageCount: job.pageCount };
}

async function startExport(exportId: string): Promise<void> {
  const fn = env.bookExportFunction();
  if (fn === '') {
    const { runExport } = await import('../book/run.js');
    await runExport(exportId);
    return;
  }
  await lambda.send(new InvokeCommand({ FunctionName: fn, InvocationType: 'Event', Payload: JSON.stringify({ exportId }) }));
}

export function registerBookRoutes(app: Hono<AuthedEnv>): void {
  app.use('/books', requireMember);
  app.use('/books/*', requireMember);

  app.get('/books', async (c) => {
    const [books, names] = await Promise.all([listBooks(), memberNames()]);
    return c.json({ books: books.map((b) => toBook(b, names)) });
  });

  app.post('/books', async (c) => {
    const book = await putBook(BookInputSchema.parse(await c.req.json()), c.get('member'), null);
    return c.json({ book: toBook(book, await memberNames()) }, 201);
  });

  app.get('/books/:id', async (c) => {
    const book = await getBook(c.req.param('id'));
    if (book === null) return notFound(c);
    return c.json({ book: toBook(book, await memberNames()), canEdit: canManage(c.get('member'), book.createdById) });
  });

  app.put('/books/:id', async (c) => {
    const existing = await getBook(c.req.param('id'));
    if (existing === null) return notFound(c);
    if (!canManage(c.get('member'), existing.createdById)) throw new ApiError(403, 'forbidden', 'Only the person who made this book can change it');
    const book = await putBook(BookInputSchema.parse(await c.req.json()), c.get('member'), existing);
    return c.json({ book: toBook(book, await memberNames()) });
  });

  app.delete('/books/:id', async (c) => {
    const existing = await getBook(c.req.param('id'));
    if (existing === null) return notFound(c);
    if (!canManage(c.get('member'), existing.createdById)) throw new ApiError(403, 'forbidden', 'Only the person who made this book can remove it');
    await deleteBook(existing.id);
    return c.body(null, 204);
  });

  app.post('/books/:id/export', async (c) => {
    const book = await getBook(c.req.param('id'));
    if (book === null) return notFound(c);
    if (book.recipeIds.length === 0) throw new ApiError(400, 'empty_book', 'Pick at least one recipe first');
    const job = await createExport(book.id, c.get('member').id);
    await startExport(job.id);
    return c.json({ export: await toExport((await getExport(job.id)) ?? job) }, 202);
  });

  app.get('/books/exports/:id', async (c) => {
    const job = await getExport(c.req.param('id'));
    if (job === null) return notFound(c);
    return c.json({ export: await toExport(job) });
  });
}
