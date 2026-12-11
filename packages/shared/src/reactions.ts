import { z } from 'zod';

export const REACTION_KINDS = ['heart', 'yum', 'laugh'] as const;
export const ReactionKindSchema = z.enum(REACTION_KINDS);
export type ReactionKind = z.infer<typeof ReactionKindSchema>;

export const REACTION_LABELS: Record<ReactionKind, string> = {
  heart: 'Love it',
  yum: 'Yum',
  laugh: 'Ha',
};

export const ReactionInputSchema = z.object({
  target: z.union([z.literal('recipe'), z.string().uuid()]),
  kind: ReactionKindSchema,
  on: z.boolean(),
});
