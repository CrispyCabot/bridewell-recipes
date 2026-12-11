import { DeleteCommand, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { daysFromNow, epochSeconds, randomToken, sha256 } from '../crypto.js';
import { db, table } from './client.js';
import type { InviteItem } from './InviteItem.js';
import { keys } from './keys.js';
import { type MemberItem } from './MemberItem.js';
import { setInviteHash } from './members.js';

export const INVITE_DAYS = 120;

export async function createInvite(member: MemberItem, recipeId: string | null): Promise<{ token: string; expiresAt: string }> {
  if (member.inviteHash !== null) {
    await db.send(new DeleteCommand({ TableName: table(), Key: keys.invite(member.inviteHash) }));
  }
  const token = randomToken(18);
  const hash = sha256(token);
  const expires = daysFromNow(INVITE_DAYS);
  const item: InviteItem = { memberId: member.id, recipeId, expiresAt: expires.toISOString(), ttl: epochSeconds(expires) };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.invite(hash), ...item } }));
  await setInviteHash(member.id, hash);
  return { token, expiresAt: item.expiresAt };
}

export async function useInvite(token: string): Promise<InviteItem | null> {
  const hash = sha256(token);
  const res = await db.send(new DeleteCommand({ TableName: table(), Key: keys.invite(hash), ReturnValues: 'ALL_OLD' }));
  const item = res.Attributes as InviteItem | undefined;
  if (item === undefined || Date.parse(item.expiresAt) < Date.now()) return null;
  await setInviteHash(item.memberId, null).catch(() => undefined);
  return item;
}

export async function peekInvite(token: string): Promise<InviteItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.invite(sha256(token)) }));
  return (res.Item as InviteItem | undefined) ?? null;
}
