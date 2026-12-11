import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { daysFromNow, epochSeconds, newId } from '../crypto.js';
import { db, table } from './client.js';
import type { ExportItem } from './ExportItem.js';
import { keys } from './keys.js';

export async function createExport(bookId: string, requestedById: string): Promise<ExportItem> {
  const item: ExportItem = { id: newId(), bookId, requestedById, status: 'working', pdfKey: null, pageCount: null, ttl: epochSeconds(daysFromNow(2)) };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.bookExport(item.id), ...item } }));
  return item;
}

export async function getExport(id: string): Promise<ExportItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.bookExport(id) }));
  return (res.Item as ExportItem | undefined) ?? null;
}

export async function finishExport(id: string, result: { pdfKey: string; pageCount: number } | null): Promise<void> {
  await db.send(new UpdateCommand({
    TableName: table(),
    Key: keys.bookExport(id),
    UpdateExpression: 'SET #status = :status, pdfKey = :key, pageCount = :pages',
    ExpressionAttributeNames: { '#status': 'status' },
    ExpressionAttributeValues: {
      ':status': result === null ? 'failed' : 'done',
      ':key': result?.pdfKey ?? null,
      ':pages': result?.pageCount ?? null,
    },
  }));
}
