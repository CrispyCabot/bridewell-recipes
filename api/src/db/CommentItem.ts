import type { CommentKind } from '@br/shared';

export interface CommentItem {
  id: string;
  recipeId: string;
  kind: CommentKind;
  text: string;
  photo: string | null;
  parentId: string | null;
  authorId: string;
  authorName: string;
  createdAt: string;
  editedAt?: string;
}
