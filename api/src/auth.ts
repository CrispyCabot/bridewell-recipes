import { createMiddleware } from 'hono/factory';
import type { AuthedEnv } from './AuthedEnv.js';
import { getMember, markSeen } from './db/members.js';
import { findSession } from './db/sessions.js';
import type { MemberItem } from './db/MemberItem.js';
import { ApiError } from './errors.js';
import type { RecipeItem } from './db/RecipeItem.js';

export function bearer(header: string | undefined): string | null {
  return header !== undefined && header.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
}

export async function memberForToken(token: string): Promise<MemberItem | null> {
  const session = await findSession(token);
  return session === null ? null : getMember(session.memberId);
}

export const requireMember = createMiddleware<AuthedEnv>(async (c, next) => {
  const token = bearer(c.req.header('Authorization'));
  const member = token === null ? null : await memberForToken(token);
  if (token === null || member === null) throw new ApiError(401, 'unauthorized', 'Please sign in again');
  c.set('member', member);
  c.set('sessionToken', token);
  await markSeen(member);
  await next();
});

export const requireAdmin = createMiddleware<AuthedEnv>(async (c, next) => {
  if (c.get('member').role !== 'admin') throw new ApiError(403, 'forbidden', 'Only an admin can do that');
  await next();
});

export const canManage = (member: MemberItem, ownerId: string) => member.role === 'admin' || member.id === ownerId;
export const canEditRecipe = (member: MemberItem, recipe: RecipeItem) => canManage(member, recipe.createdById) || member.id === recipe.ownerId;
