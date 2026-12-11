import { DeleteCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { epochSeconds, randomToken, sha256 } from '../crypto.js';
import { db, table } from './client.js';
import { keys } from './keys.js';
import type { OAuthCodeItem } from './OAuthCodeItem.js';

export async function createOAuthCode(memberId: string, redirectUri: string, codeChallenge: string): Promise<string> {
  const code = randomToken();
  const expires = new Date(Date.now() + 5 * 60_000);
  const item: OAuthCodeItem = { memberId, redirectUri, codeChallenge, expiresAt: expires.toISOString(), ttl: epochSeconds(expires) };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.oauthCode(sha256(code)), ...item } }));
  return code;
}

export async function useOAuthCode(code: string): Promise<OAuthCodeItem | null> {
  const res = await db.send(new DeleteCommand({ TableName: table(), Key: keys.oauthCode(sha256(code)), ReturnValues: 'ALL_OLD' }));
  const item = res.Attributes as OAuthCodeItem | undefined;
  return item === undefined || Date.parse(item.expiresAt) < Date.now() ? null : item;
}
