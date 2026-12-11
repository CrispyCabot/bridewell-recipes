import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { daysFromNow, epochSeconds, newId, nowIso } from '../crypto.js';
import type { ActivityItem } from './ActivityItem.js';
import { db, queryPartition, table } from './client.js';
import { keys } from './keys.js';

export const monthOf = (iso: string) => iso.slice(0, 7);

export async function recordActivity(entry: Omit<ActivityItem, 'at'>): Promise<void> {
  const at = nowIso();
  const item: ActivityItem = { ...entry, at };
  await db
    .send(new PutCommand({ TableName: table(), Item: { ...keys.activity(monthOf(at), `${at}#${newId()}`), ...item, ttl: epochSeconds(daysFromNow(100)) } }))
    .catch((err: unknown) => console.error('could not record activity', err));
}

export async function listActivity(month: string): Promise<ActivityItem[]> {
  return queryPartition<ActivityItem>(`ACTIVITY#${month}`, '');
}
