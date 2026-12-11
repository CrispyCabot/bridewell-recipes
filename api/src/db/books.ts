import { DeleteCommand, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { BookInput } from '@br/shared';
import { newId, nowIso } from '../crypto.js';
import type { BookItem } from './BookItem.js';
import { db, queryPartition, table } from './client.js';
import { keys } from './keys.js';

function strip(item: Record<string, unknown>): BookItem {
  const { PK: _pk, SK: _sk, ...rest } = item;
  return rest as unknown as BookItem;
}

export async function listBooks(): Promise<BookItem[]> {
  const items = await queryPartition<Record<string, unknown>>('BOOKS', 'BOOK#');
  return items.map(strip).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getBook(id: string): Promise<BookItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.book(id) }));
  return res.Item === undefined ? null : strip(res.Item);
}

export async function putBook(input: BookInput, owner: { id: string; name: string }, existing: BookItem | null): Promise<BookItem> {
  const item: BookItem = {
    ...input,
    id: existing?.id ?? newId(),
    createdById: existing?.createdById ?? owner.id,
    createdByName: existing?.createdByName ?? owner.name,
    updatedAt: nowIso(),
  };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.book(item.id), ...item } }));
  return item;
}

export async function deleteBook(id: string): Promise<void> {
  await db.send(new DeleteCommand({ TableName: table(), Key: keys.book(id) }));
}
