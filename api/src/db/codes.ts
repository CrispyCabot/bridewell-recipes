import { DeleteCommand, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { epochSeconds, sameHash, sha256, sixDigitCode } from '../crypto.js';
import { ApiError } from '../errors.js';
import { db, table } from './client.js';
import type { CodeItem } from './CodeItem.js';
import { keys } from './keys.js';

export const CODE_MINUTES = 15;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_CODES_PER_HOUR = 5;

export async function issueCode(email: string): Promise<string> {
  const hourStart = Math.floor(Date.now() / 3_600_000) * 3600;
  try {
    await db.send(new UpdateCommand({
      TableName: table(),
      Key: keys.codeSends(email),
      UpdateExpression: 'SET sent = if_not_exists(sent, :zero) + :one, #ttl = :ttl',
      ConditionExpression: 'attribute_not_exists(sent) OR sent < :max OR #ttl < :now',
      ExpressionAttributeNames: { '#ttl': 'ttl' },
      ExpressionAttributeValues: { ':zero': 0, ':one': 1, ':max': MAX_CODES_PER_HOUR, ':ttl': hourStart + 3600, ':now': epochSeconds(new Date()) },
    }));
  } catch (err) {
    if ((err as { name?: string }).name === 'ConditionalCheckFailedException') {
      throw new ApiError(429, 'too_many_codes', 'Too many codes asked for. Try again in an hour.');
    }
    throw err;
  }

  const code = sixDigitCode();
  const expires = new Date(Date.now() + CODE_MINUTES * 60_000);
  const item: CodeItem = { codeHash: sha256(`${email}:${code}`), attempts: 0, expiresAt: expires.toISOString(), ttl: epochSeconds(expires) };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.code(email), ...item } }));
  return code;
}

export async function checkCode(email: string, code: string): Promise<boolean> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.code(email) }));
  const item = res.Item as CodeItem | undefined;
  if (item === undefined || Date.parse(item.expiresAt) < Date.now() || item.attempts >= MAX_CODE_ATTEMPTS) return false;
  if (sameHash(item.codeHash, sha256(`${email}:${code.trim()}`))) {
    await db.send(new DeleteCommand({ TableName: table(), Key: keys.code(email) }));
    return true;
  }
  await db.send(new UpdateCommand({
    TableName: table(),
    Key: keys.code(email),
    UpdateExpression: 'SET attempts = attempts + :one',
    ExpressionAttributeValues: { ':one': 1 },
  }));
  return false;
}
