import { createSign } from 'node:crypto';
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { env } from '../env.js';
import type { PushMessage } from './PushMessage.js';
import type { ServiceAccount } from './ServiceAccount.js';

const secrets = new SecretsManagerClient({});

let account: Promise<ServiceAccount | null> | undefined;
let accessToken: { value: string; expiresAt: number } | undefined;

async function loadAccount(): Promise<ServiceAccount | null> {
  const arn = env.firebaseSecretArn();
  if (arn === '') return null;
  const result = await secrets.send(new GetSecretValueCommand({ SecretId: arn }));
  const parsed = JSON.parse(result.SecretString ?? '{}') as Partial<ServiceAccount>;
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) return null;
  return { project_id: parsed.project_id, client_email: parsed.client_email, private_key: parsed.private_key };
}

const b64 = (value: string | Buffer) => Buffer.from(value).toString('base64url');

async function token(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (accessToken !== undefined && accessToken.expiresAt > now + 60) return accessToken.value;
  const header = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));
  const signature = createSign('RSA-SHA256').update(`${header}.${claims}`).sign(sa.private_key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${b64(signature)}` }),
  });
  if (!res.ok) throw new Error(`Firebase token request failed: ${res.status}`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  accessToken = { value: body.access_token, expiresAt: now + body.expires_in };
  return accessToken.value;
}

export async function pushConfigured(): Promise<boolean> {
  account ??= loadAccount();
  return (await account) !== null;
}

export async function sendPush(deviceToken: string, message: PushMessage): Promise<'sent' | 'stale' | 'failed'> {
  account ??= loadAccount();
  const sa = await account;
  if (sa === null) return 'failed';
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await token(sa)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: {
        token: deviceToken,
        notification: { title: message.title, body: message.body },
        data: { path: message.path },
        android: { priority: 'high' },
      },
    }),
  });
  if (res.ok) return 'sent';
  const text = await res.text();
  if (res.status === 404 || text.includes('UNREGISTERED')) return 'stale';
  console.error(`push failed: ${res.status} ${text}`);
  return 'failed';
}
