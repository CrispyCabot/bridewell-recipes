import { MemberChangesSchema, MemberInputSchema } from '@br/shared';
import type { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../AuthedEnv.js';
import { requireAdmin, requireMember } from '../auth.js';
import { deleteContentBy } from '../content.js';
import { createInvite } from '../db/invites.js';
import type { MemberItem } from '../db/MemberItem.js';
import { createMember, deleteMember, getMember, listMembers, updateMember } from '../db/members.js';
import { env } from '../env.js';
import { notFound } from '../errors.js';
import { sendEmail } from '../mail/send.js';
import { inviteEmail } from '../mail/templates.js';
import { toMember } from '../views.js';
import { ensureAnotherAdmin } from './me.js';

export const InviteOptionsSchema = z.object({ sendEmail: z.boolean().default(false), recipeId: z.string().uuid().nullable().default(null) });

export async function inviteMember(member: MemberItem, inviter: string, options: z.infer<typeof InviteOptionsSchema>) {
  const { token, expiresAt } = await createInvite(member, options.recipeId);
  const url = `${env.webOrigin()}/i/${token}`;
  const emailed = options.sendEmail ? await sendEmail(member.email, inviteEmail(member.name, inviter, url)) : false;
  return { memberId: member.id, url, expiresAt, emailed };
}

export function registerAdminRoutes(app: Hono<AuthedEnv>): void {
  app.use('/admin/*', requireMember, requireAdmin);

  app.get('/admin/members', async (c) => {
    const members = await listMembers();
    return c.json({ members: members.map((m) => ({ ...toMember(m), invitePending: m.inviteHash !== null })) });
  });

  app.post('/admin/members', async (c) => {
    const body = MemberInputSchema.extend(InviteOptionsSchema.shape).parse(await c.req.json());
    const member = await createMember(body);
    const invite = await inviteMember(member, c.get('member').name, body);
    return c.json({ member: toMember(member), invite }, 201);
  });

  app.patch('/admin/members/:id', async (c) => {
    const body = MemberChangesSchema.parse(await c.req.json());
    const member = await getMember(c.req.param('id'));
    if (member === null) return notFound(c);
    if (body.role === 'member') await ensureAnotherAdmin(member.id);
    return c.json({ member: toMember(await updateMember(member, body)) });
  });

  app.delete('/admin/members/:id', async (c) => {
    const member = await getMember(c.req.param('id'));
    if (member === null) return notFound(c);
    await ensureAnotherAdmin(member.id);
    if (c.req.query('content') === 'delete') await deleteContentBy(member.id);
    await deleteMember(member);
    return c.body(null, 204);
  });

  app.post('/admin/members/:id/invite', async (c) => {
    const options = InviteOptionsSchema.parse(await c.req.json().catch(() => ({})));
    const member = await getMember(c.req.param('id'));
    if (member === null) return notFound(c);
    return c.json({ invite: await inviteMember(member, c.get('member').name, options) });
  });
}
