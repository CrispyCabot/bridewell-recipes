import { DeleteCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { nowIso } from '../crypto.js';
import { db, queryPartition, table } from './client.js';
import { keys } from './keys.js';

export async function savePushToken(memberId: string, token: string): Promise<void> {
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.pushToken(memberId, token), token, updatedAt: nowIso() } }));
}

export async function removePushToken(memberId: string, token: string): Promise<void> {
  await db.send(new DeleteCommand({ TableName: table(), Key: keys.pushToken(memberId, token) }));
}

export async function listPushTokens(memberId: string): Promise<string[]> {
  const items = await queryPartition<{ token: string }>(keys.memberPartition(memberId), 'PUSH#');
  return items.map((i) => i.token);
}
