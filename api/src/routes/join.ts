import { MemberInputSchema } from '@br/shared';
import type { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../AuthedEnv.js';
import { requireMember } from '../auth.js';
import { createJoinLink, findJoinLink, JOIN_LINK_DAYS } from '../db/joinLinks.js';
import { createMember, findMemberByEmail } from '../db/members.js';
import { createSession } from '../db/sessions.js';
import { env } from '../env.js';
import { ApiError } from '../errors.js';
import { toMe } from '../views.js';

const TokenSchema = z.string().min(10).max(100);

async function openLink(token: string) {
  const link = await findJoinLink(TokenSchema.parse(token));
  if (link === null) throw new ApiError(404, 'join_link_expired', 'This link has expired. Ask someone in the family for a new one.');
  return link;
}

export function registerJoinRoutes(app: Hono<AuthedEnv>): void {
  app.post('/members/join-link', requireMember, async (c) => {
    const { days } = z.object({ days: z.literal(JOIN_LINK_DAYS) }).parse(await c.req.json());
    const { token, expiresAt } = await createJoinLink(c.get('member'), days);
    return c.json({ url: `${env.webOrigin()}/join/${token}`, expiresAt }, 201);
  });

  app.get('/join/:token', async (c) => {
    const link = await openLink(c.req.param('token'));
    return c.json({ createdByName: link.createdByName, expiresAt: link.expiresAt });
  });

  app.post('/join/:token', async (c) => {
    await openLink(c.req.param('token'));
    const body = MemberInputSchema.omit({ role: true }).parse(await c.req.json());
    if ((await findMemberByEmail(body.email)) !== null) {
      throw new ApiError(409, 'email_taken', "You're already in the family. Sign in with your email instead.");
    }
    const member = await createMember({ ...body, role: 'member' });
    return c.json({ token: await createSession(member.id, 'web'), me: toMe(member) }, 201);
  });
}
