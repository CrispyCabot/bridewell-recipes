import { allowedAgentRedirects, isAllowedAgentRedirect } from '@chrisbridewell/agent-connect/server';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../AuthedEnv.js';
import { requireMember } from '../auth.js';
import { sha256 } from '../crypto.js';
import { createOAuthCode, useOAuthCode } from '../db/oauthCodes.js';
import { createSession } from '../db/sessions.js';
import { env } from '../env.js';
import { ApiError } from '../errors.js';

export const CONNECTOR_CLIENT_ID = 'bridewell-recipes-connector';
const SCOPE = 'recipes';

function oauthError(c: Context, status: 400 | 401, error: string, description: string): Response {
  c.header('Cache-Control', 'no-store');
  return c.json({ error, error_description: description }, status);
}

export const resourceMetadataUrl = () => `${env.apiOrigin()}/.well-known/oauth-protected-resource`;

export function registerOAuthRoutes(app: Hono<AuthedEnv>): void {
  const protectedResource = (c: Context) =>
    c.json({
      resource: `${env.apiOrigin()}/mcp`,
      authorization_servers: [env.apiOrigin()],
      bearer_methods_supported: ['header'],
      scopes_supported: [SCOPE],
      resource_name: 'Bridewell Family Recipes',
    });
  app.get('/.well-known/oauth-protected-resource', protectedResource);
  app.get('/.well-known/oauth-protected-resource/mcp', protectedResource);

  app.get('/.well-known/oauth-authorization-server', (c) => {
    const origin = env.apiOrigin();
    return c.json({
      issuer: origin,
      authorization_endpoint: `${origin}/oauth/authorize`,
      token_endpoint: `${origin}/oauth/token`,
      registration_endpoint: `${origin}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      scopes_supported: [SCOPE],
      authorization_response_iss_parameter_supported: true,
    });
  });

  app.post('/oauth/register', async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { redirect_uris?: unknown; client_name?: unknown };
    const redirectUris = allowedAgentRedirects(body.redirect_uris);
    if (redirectUris.length === 0) {
      return oauthError(c, 400, 'invalid_redirect_uri', 'redirect_uris must include a supported AI assistant callback');
    }
    c.header('Cache-Control', 'no-store');
    return c.json(
      {
        client_id: CONNECTOR_CLIENT_ID,
        client_id_issued_at: Math.floor(Date.now() / 1000),
        ...(typeof body.client_name === 'string' ? { client_name: body.client_name } : {}),
        redirect_uris: redirectUris,
        grant_types: ['authorization_code'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: SCOPE,
      },
      201,
    );
  });

  app.get('/oauth/authorize', (c) => {
    const q = c.req.query();
    if (q.client_id !== CONNECTOR_CLIENT_ID) return oauthError(c, 400, 'invalid_client', 'Unknown client_id');
    if (q.response_type !== 'code') return oauthError(c, 400, 'unsupported_response_type', 'Only response_type=code is supported');
    if (q.redirect_uri === undefined || !isAllowedAgentRedirect(q.redirect_uri)) {
      return oauthError(c, 400, 'invalid_request', 'redirect_uri is not a supported AI assistant callback');
    }
    if (q.code_challenge === undefined || q.code_challenge === '' || q.code_challenge_method !== 'S256') {
      return oauthError(c, 400, 'invalid_request', 'PKCE with code_challenge_method=S256 is required');
    }
    const page = new URL(`${env.webOrigin()}/connect`);
    page.searchParams.set('redirect_uri', q.redirect_uri);
    page.searchParams.set('code_challenge', q.code_challenge);
    if (q.state !== undefined) page.searchParams.set('state', q.state);
    return c.redirect(page.toString(), 302);
  });

  app.post('/oauth/approve', requireMember, async (c) => {
    const body = z
      .object({ redirectUri: z.string(), codeChallenge: z.string().min(20).max(200), state: z.string().max(2000).optional() })
      .parse(await c.req.json());
    if (!isAllowedAgentRedirect(body.redirectUri)) throw new ApiError(400, 'bad_redirect', 'That assistant is not supported');
    const code = await createOAuthCode(c.get('member').id, body.redirectUri, body.codeChallenge);
    const target = new URL(body.redirectUri);
    target.searchParams.set('code', code);
    target.searchParams.set('iss', env.apiOrigin());
    if (body.state !== undefined) target.searchParams.set('state', body.state);
    return c.json({ redirectTo: target.toString() });
  });

  app.post('/oauth/token', async (c) => {
    let form: Record<string, string>;
    try {
      const parsed = await c.req.parseBody();
      form = Object.fromEntries(Object.entries(parsed).filter((e): e is [string, string] => typeof e[1] === 'string'));
    } catch {
      return oauthError(c, 400, 'invalid_request', 'Body must be application/x-www-form-urlencoded');
    }
    if (form.client_id !== undefined && form.client_id !== CONNECTOR_CLIENT_ID) return oauthError(c, 401, 'invalid_client', 'Unknown client_id');
    if (form.grant_type !== 'authorization_code') return oauthError(c, 400, 'unsupported_grant_type', 'Only authorization_code is supported');
    const { code, code_verifier: verifier, redirect_uri: redirectUri } = form;
    if (code === undefined || verifier === undefined || redirectUri === undefined) {
      return oauthError(c, 400, 'invalid_request', 'code, code_verifier and redirect_uri are required');
    }
    const grant = await useOAuthCode(code);
    if (grant === null || grant.redirectUri !== redirectUri || sha256(verifier) !== grant.codeChallenge) {
      return oauthError(c, 400, 'invalid_grant', 'The sign-in code is not valid');
    }
    c.header('Cache-Control', 'no-store');
    return c.json({
      access_token: await createSession(grant.memberId, 'connector'),
      token_type: 'Bearer',
      expires_in: 365 * 86_400,
      scope: SCOPE,
    });
  });
}
