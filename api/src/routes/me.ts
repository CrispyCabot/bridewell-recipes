import { MemberInputSchema, NotificationSettingsSchema } from '@br/shared';
import type { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../AuthedEnv.js';
import { requireMember } from '../auth.js';
import { deleteContentBy } from '../content.js';
import { createMember, deleteMember, getMember, listMembers, setNotifications, updateMember } from '../db/members.js';
import { removePushToken, savePushToken } from '../db/pushTokens.js';
import { ApiError } from '../errors.js';
import { toMe, toMember } from '../views.js';
import { InviteOptionsSchema, inviteMember } from './admin.js';
import { sameHash } from '../crypto.js';

const UnsubscribeSchema = z.object({
  m: z.string().uuid(),
  t: z.string().min(10).max(100),
  kind: z.enum(['myRecipes', 'replies', 'monthlyDigest', 'everything']),
});

export async function ensureAnotherAdmin(memberId: string): Promise<void> {
  const admins = (await listMembers()).filter((m) => m.role === 'admin');
  if (admins.length === 1 && admins[0]?.id === memberId) {
    throw new ApiError(409, 'last_admin', 'Make someone else an admin first.');
  }
}

export function registerMeRoutes(app: Hono<AuthedEnv>): void {
  app.get('/me', requireMember, (c) => c.json({ me: toMe(c.get('member')) }));

  app.patch('/me', requireMember, async (c) => {
    const body = z
      .object({ name: z.string().trim().min(1).max(80).optional(), notifications: NotificationSettingsSchema.optional() })
      .parse(await c.req.json());
    let member = c.get('member');
    if (body.name !== undefined) member = await updateMember(member, { name: body.name });
    if (body.notifications !== undefined) {
      await setNotifications(member.id, body.notifications);
      member = { ...member, notifications: body.notifications };
    }
    return c.json({ me: toMe(member) });
  });

  app.delete('/me', requireMember, async (c) => {
    const member = c.get('member');
    await ensureAnotherAdmin(member.id);
    if (c.req.query('content') === 'delete') await deleteContentBy(member.id);
    await deleteMember(member);
    return c.body(null, 204);
  });

  app.put('/me/push-token', requireMember, async (c) => {
    const { token } = z.object({ token: z.string().min(10).max(4096) }).parse(await c.req.json());
    await savePushToken(c.get('member').id, token);
    return c.body(null, 204);
  });

  app.delete('/me/push-token', requireMember, async (c) => {
    const { token } = z.object({ token: z.string().min(10).max(4096) }).parse(await c.req.json());
    await removePushToken(c.get('member').id, token);
    return c.body(null, 204);
  });

  app.get('/members', requireMember, async (c) => {
    const members = await listMembers();
    return c.json({ members: members.map((m) => ({ id: m.id, name: m.name })) });
  });

  app.post('/members', requireMember, async (c) => {
    const body = MemberInputSchema.omit({ role: true }).extend(InviteOptionsSchema.shape).parse(await c.req.json());
    const member = await createMember({ ...body, role: 'member' });
    const invite = await inviteMember(member, c.get('member').name, body);
    return c.json({ member: toMember(member), invite }, 201);
  });

  app.post('/unsubscribe', async (c) => {
    const { m, t, kind } = UnsubscribeSchema.parse(await c.req.json());
    const member = await getMember(m);
    if (member === null || !sameHash(member.unsubscribeToken, t)) {
      throw new ApiError(404, 'not_found', 'That link no longer works. You can change emails in Settings.');
    }
    await setNotifications(member.id, { ...member.notifications, [kind]: false });
    return c.json({ kind });
  });
}
