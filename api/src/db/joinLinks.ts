import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { daysFromNow, epochSeconds, randomToken, sha256 } from '../crypto.js';
import { db, table } from './client.js';
import type { JoinLinkItem } from './JoinLinkItem.js';
import { keys } from './keys.js';
import type { MemberItem } from './MemberItem.js';

export const JOIN_LINK_DAYS = [1, 7, 30] as const;

export async function createJoinLink(creator: MemberItem, days: number): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken(18);
  const expires = daysFromNow(days);
  const item: JoinLinkItem = { createdById: creator.id, createdByName: creator.name, expiresAt: expires.toISOString(), ttl: epochSeconds(expires) };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.joinLink(sha256(token)), ...item } }));
  return { token, expiresAt: item.expiresAt };
}

export async function findJoinLink(token: string): Promise<JoinLinkItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.joinLink(sha256(token)) }));
  const item = res.Item as JoinLinkItem | undefined;
  return item === undefined || Date.parse(item.expiresAt) < Date.now() ? null : item;
}
