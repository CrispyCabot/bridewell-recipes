import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import type { Context, Hono } from 'hono';
import { env } from '../env.js';
import type { AuthedEnv } from '../AuthedEnv.js';
import { bearer, memberForToken } from '../auth.js';
import { resourceMetadataUrl } from './oauth.js';
import { type ApiCaller, createMcpServer } from './server.js';

export type InProcessDispatch = (request: Request) => Response | Promise<Response>;

function unauthorized(c: Context, description: string, tokenPresented: boolean): Response {
  const challenge = tokenPresented ? `Bearer error="invalid_token", error_description="${description}"` : `Bearer realm="${env.siteId()}"`;
  c.header('WWW-Authenticate', `${challenge}, resource_metadata="${resourceMetadataUrl()}"`);
  return c.json({ error: { code: 'unauthorized', message: description } }, 401);
}

export function registerMcpRoutes(app: Hono<AuthedEnv>, dispatch: InProcessDispatch): void {
  app.all('/mcp', async (c) => {
    const header = c.req.header('Authorization') ?? '';
    const token = bearer(header);
    if (token === null) return unauthorized(c, 'Missing bearer token', false);
    if ((await memberForToken(token)) === null) return unauthorized(c, 'Invalid or expired token', true);
    if (c.req.method !== 'POST') {
      c.header('Allow', 'POST');
      return c.json({ error: { code: 'method_not_allowed', message: 'This server is stateless; use POST' } }, 405);
    }

    const api: ApiCaller = (path, init = {}) =>
      Promise.resolve(
        dispatch(
          new Request(`http://in-process${path}`, {
            method: init.method ?? 'GET',
            headers: { Authorization: header, ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }) },
            ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
          }),
        ),
      );

    const server = createMcpServer(api);
    const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
    await server.connect(transport);
    try {
      return await transport.handleRequest(c.req.raw);
    } finally {
      await server.close();
    }
  });
}
