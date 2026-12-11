import { z } from 'zod';
import type { Hono } from 'hono';
import type { AuthedEnv } from '../AuthedEnv.js';
import { requireMember } from '../auth.js';
import { checkCode, issueCode } from '../db/codes.js';
import { useInvite } from '../db/invites.js';
import { findMemberByEmail, getMember } from '../db/members.js';
import { createSession, deleteSession } from '../db/sessions.js';
import { ApiError } from '../errors.js';
import { sendEmail } from '../mail/send.js';
import { codeEmail } from '../mail/templates.js';
import { toMe } from '../views.js';

const EmailSchema = z.object({ email: z.string().trim().toLowerCase().email() });

export function registerAuthRoutes(app: Hono<AuthedEnv>): void {
  app.post('/auth/invite', async (c) => {
    const { token } = z.object({ token: z.string().min(10).max(100) }).parse(await c.req.json());
    const invite = await useInvite(token);
    const member = invite === null ? null : await getMember(invite.memberId);
    if (invite === null || member === null) {
      throw new ApiError(404, 'invite_used', 'This link has already been used or is too old.');
    }
    return c.json({ token: await createSession(member.id, 'web'), me: toMe(member), recipeId: invite.recipeId });
  });

  app.post('/auth/code', async (c) => {
    const { email } = EmailSchema.parse(await c.req.json());
    const member = await findMemberByEmail(email);
    if (member !== null) await sendEmail(member.email, codeEmail(await issueCode(member.email)));
    return c.json({ sent: true });
  });

  app.post('/auth/code/verify', async (c) => {
    const { email, code } = EmailSchema.extend({ code: z.string().trim().regex(/^\d{6}$/) }).parse(await c.req.json());
    const member = await findMemberByEmail(email);
    if (member === null || !(await checkCode(member.email, code))) {
      throw new ApiError(400, 'wrong_code', 'That code did not work. Check the newest email, or ask for a new code.');
    }
    return c.json({ token: await createSession(member.id, 'web'), me: toMe(member) });
  });

  app.post('/auth/sign-out', requireMember, async (c) => {
    await deleteSession(c.get('sessionToken'));
    return c.body(null, 204);
  });
}
