import { z } from 'zod';
import { MAX_COMMENT_LENGTH } from './limits.js';
import { PhotoKeySchema } from './recipeInput.js';

export const CommentKindSchema = z.enum(['comment', 'made']);
export type CommentKind = z.infer<typeof CommentKindSchema>;

export const CommentInputSchema = z
  .object({
    kind: CommentKindSchema.default('comment'),
    text: z.string().trim().max(MAX_COMMENT_LENGTH).default(''),
    photo: PhotoKeySchema.nullable().default(null),
    parentId: z.string().uuid().nullable().default(null),
  })
  .refine((c) => c.kind === 'made' || c.text.length > 0, { message: 'A comment needs some text' });

export type CommentInput = z.infer<typeof CommentInputSchema>;

export const CommentEditSchema = z.object({ text: z.string().trim().max(MAX_COMMENT_LENGTH) });
