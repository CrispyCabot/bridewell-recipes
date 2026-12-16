import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { AuthedEnv } from './AuthedEnv.js';
import { errorHandler, notFound } from './errors.js';
import { registerOAuthRoutes } from './mcp/oauth.js';
import { registerMcpRoutes } from './mcp/routes.js';
import { requestBodyLimit } from './requestBodyLimit.js';
import { registerAdminRoutes } from './routes/admin.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerBookRoutes } from './routes/books.js';
import { registerJoinRoutes } from './routes/join.js';
import { registerMeRoutes } from './routes/me.js';
import { registerPhotoRoutes } from './routes/photos.js';
import { registerRecipeRoutes } from './routes/recipes.js';

export const ANDROID_APP_ORIGIN = 'https://localhost';

export function createApp(): Hono<AuthedEnv> {
  const app = new Hono<AuthedEnv>();

  app.use(
    '*',
    cors({
      origin: (origin) => (origin === ANDROID_APP_ORIGIN ? origin : (process.env.WEB_ORIGIN ?? origin)),
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type'],
    }),
  );
  app.use('*', requestBodyLimit);

  app.get('/health', (c) => c.json({ status: 'ok' }));

  registerAuthRoutes(app);
  registerMeRoutes(app);
  registerJoinRoutes(app);
  registerAdminRoutes(app);
  registerRecipeRoutes(app);
  registerPhotoRoutes(app);
  registerBookRoutes(app);
  registerOAuthRoutes(app);
  registerMcpRoutes(app, (request) => app.fetch(request));

  app.notFound(notFound);
  app.onError(errorHandler);
  return app;
}
