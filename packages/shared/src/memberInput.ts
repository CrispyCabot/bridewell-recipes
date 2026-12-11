import { z } from 'zod';
import { MAX_NAME_LENGTH } from './limits.js';

export const MemberRoleSchema = z.enum(['member', 'admin']);
export type MemberRole = z.infer<typeof MemberRoleSchema>;

export const MemberInputSchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  email: z.string().trim().toLowerCase().email(),
  role: MemberRoleSchema.default('member'),
});

export type MemberInput = z.infer<typeof MemberInputSchema>;

export const MemberChangesSchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  role: MemberRoleSchema.optional(),
});
