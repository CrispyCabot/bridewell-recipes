import { DeleteCommand, GetCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { DEFAULT_NOTIFICATION_SETTINGS, type Member, type MemberInput, type NotificationSettings } from '@br/shared';
import { newId, nowIso, randomToken } from '../crypto.js';
import { ApiError } from '../errors.js';
import { db, queryPartition, table } from './client.js';
import { keys } from './keys.js';
import type { MemberItem } from './MemberItem.js';

function strip(item: Record<string, unknown>): MemberItem {
  const { PK: _pk, SK: _sk, ...rest } = item;
  return rest as unknown as MemberItem;
}

export function toMember(item: MemberItem): Member {
  return {
    id: item.id,
    name: item.name,
    email: item.email,
    role: item.role,
    createdAt: item.createdAt,
    joinedAt: item.joinedAt,
    lastSeenAt: item.lastSeenAt,
  };
}

export async function getMember(id: string): Promise<MemberItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.member(id) }));
  return res.Item === undefined ? null : strip(res.Item);
}

export async function listMembers(): Promise<MemberItem[]> {
  const items = await queryPartition<Record<string, unknown>>('MEMBERS', 'MEMBER#');
  return items.map(strip).sort((a, b) => a.name.localeCompare(b.name));
}

export async function memberNames(): Promise<Map<string, string>> {
  return new Map((await listMembers()).map((m) => [m.id, m.name]));
}

export async function findMemberByEmail(email: string): Promise<MemberItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.email(email.toLowerCase()) }));
  const id = res.Item?.memberId as string | undefined;
  return id === undefined ? null : getMember(id);
}

export async function createMember(input: MemberInput): Promise<MemberItem> {
  const item: MemberItem = {
    id: newId(),
    name: input.name,
    email: input.email.toLowerCase(),
    role: input.role,
    createdAt: nowIso(),
    joinedAt: null,
    lastSeenAt: null,
    notifications: DEFAULT_NOTIFICATION_SETTINGS,
    unsubscribeToken: randomToken(18),
    inviteHash: null,
  };
  try {
    await db.send(
      new TransactWriteCommand({
        TransactItems: [
          { Put: { TableName: table(), Item: { ...keys.email(item.email), memberId: item.id }, ConditionExpression: 'attribute_not_exists(PK)' } },
          { Put: { TableName: table(), Item: { ...keys.member(item.id), ...item } } },
        ],
      }),
    );
  } catch (err) {
    if ((err as { name?: string }).name === 'TransactionCanceledException') {
      throw new ApiError(409, 'email_taken', 'Someone in the family already uses that email');
    }
    throw err;
  }
  return item;
}

export async function updateMember(existing: MemberItem, changes: { [K in keyof MemberInput]?: MemberInput[K] | undefined }): Promise<MemberItem> {
  const next: MemberItem = {
    ...existing,
    ...(changes.name === undefined ? {} : { name: changes.name }),
    ...(changes.role === undefined ? {} : { role: changes.role }),
    ...(changes.email === undefined ? {} : { email: changes.email.toLowerCase() }),
  };
  if (next.email === existing.email) {
    await db.send(new UpdateCommand({
      TableName: table(),
      Key: keys.member(existing.id),
      UpdateExpression: 'SET #name = :name, #role = :role',
      ExpressionAttributeNames: { '#name': 'name', '#role': 'role' },
      ExpressionAttributeValues: { ':name': next.name, ':role': next.role },
    }));
    return next;
  }
  try {
    await db.send(
      new TransactWriteCommand({
        TransactItems: [
          { Put: { TableName: table(), Item: { ...keys.email(next.email), memberId: next.id }, ConditionExpression: 'attribute_not_exists(PK)' } },
          { Delete: { TableName: table(), Key: keys.email(existing.email) } },
          { Put: { TableName: table(), Item: { ...keys.member(next.id), ...next } } },
        ],
      }),
    );
  } catch (err) {
    if ((err as { name?: string }).name === 'TransactionCanceledException') {
      throw new ApiError(409, 'email_taken', 'Someone in the family already uses that email');
    }
    throw err;
  }
  return next;
}

export async function setNotifications(id: string, notifications: NotificationSettings): Promise<void> {
  await db.send(new UpdateCommand({
    TableName: table(),
    Key: keys.member(id),
    UpdateExpression: 'SET notifications = :n',
    ExpressionAttributeValues: { ':n': notifications },
  }));
}

export async function setInviteHash(id: string, hash: string | null): Promise<void> {
  await db.send(new UpdateCommand({
    TableName: table(),
    Key: keys.member(id),
    UpdateExpression: 'SET inviteHash = :h',
    ExpressionAttributeValues: { ':h': hash },
  }));
}

export async function markSeen(member: MemberItem): Promise<void> {
  const recentlySeen = member.lastSeenAt !== null && Date.now() - Date.parse(member.lastSeenAt) < 3_600_000;
  if (recentlySeen && member.joinedAt !== null) return;
  const now = nowIso();
  await db
    .send(new UpdateCommand({
      TableName: table(),
      Key: keys.member(member.id),
      UpdateExpression: member.joinedAt === null ? 'SET lastSeenAt = :now, joinedAt = :now' : 'SET lastSeenAt = :now',
      ConditionExpression: 'attribute_exists(PK)',
      ExpressionAttributeValues: { ':now': now },
    }))
    .catch((err: unknown) => console.error('could not mark member seen', err));
}

export async function deleteMember(member: MemberItem): Promise<void> {
  const owned = await queryPartition<{ PK: string; SK: string }>(keys.memberPartition(member.id), '');
  for (const item of owned) {
    await db.send(new DeleteCommand({ TableName: table(), Key: { PK: item.PK, SK: item.SK } }));
  }
  if (member.inviteHash !== null) {
    await db.send(new DeleteCommand({ TableName: table(), Key: keys.invite(member.inviteHash) }));
  }
  await db.send(new DeleteCommand({ TableName: table(), Key: keys.code(member.email) }));
  await db.send(new DeleteCommand({ TableName: table(), Key: keys.email(member.email) }));
  await db.send(new DeleteCommand({ TableName: table(), Key: keys.member(member.id) }));
}
