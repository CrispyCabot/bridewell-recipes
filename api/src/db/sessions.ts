import { DeleteCommand, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { daysFromNow, epochSeconds, nowIso, randomToken, sha256 } from '../crypto.js';
import { db, table } from './client.js';
import { keys } from './keys.js';
import type { SessionItem } from './SessionItem.js';

export const SESSION_DAYS = 365;
const TOUCH_AFTER_MS = 86_400_000;

function parse(token: string): { memberId: string; hash: string } | null {
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const memberId = token.slice(0, dot);
  const secret = token.slice(dot + 1);
  if (!/^[0-9a-f-]{36}$/.test(memberId) || secret.length < 20) return null;
  return { memberId, hash: sha256(secret) };
}

export async function createSession(memberId: string, kind: SessionItem['kind']): Promise<string> {
  const secret = randomToken();
  const now = nowIso();
  const item: SessionItem = { memberId, kind, createdAt: now, lastUsedAt: now, ttl: epochSeconds(daysFromNow(SESSION_DAYS)) };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.session(memberId, sha256(secret)), ...item } }));
  return `${memberId}.${secret}`;
}

export async function findSession(token: string): Promise<SessionItem | null> {
  const parsed = parse(token);
  if (parsed === null) return null;
  const key = keys.session(parsed.memberId, parsed.hash);
  const res = await db.send(new GetCommand({ TableName: table(), Key: key }));
  const item = res.Item as (SessionItem & { PK: string }) | undefined;
  if (item === undefined || item.ttl < epochSeconds(new Date())) return null;
  if (Date.now() - Date.parse(item.lastUsedAt) > TOUCH_AFTER_MS) {
    await db.send(new UpdateCommand({
      TableName: table(),
      Key: key,
      UpdateExpression: 'SET lastUsedAt = :now, #ttl = :ttl',
      ExpressionAttributeNames: { '#ttl': 'ttl' },
      ExpressionAttributeValues: { ':now': nowIso(), ':ttl': epochSeconds(daysFromNow(SESSION_DAYS)) },
    }));
  }
  return item;
}

export async function deleteSession(token: string): Promise<void> {
  const parsed = parse(token);
  if (parsed === null) return;
  await db.send(new DeleteCommand({ TableName: table(), Key: keys.session(parsed.memberId, parsed.hash) }));
}
