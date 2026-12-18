import type { CommentKind } from './comment.js';
import type { Photo } from './Photo.js';
import type { ReactionCount } from './ReactionCount.js';

export interface RecipeComment {
  id: string;
  kind: CommentKind;
  text: string;
  photo: Photo | null;
  parentId: string | null;
  authorId: string;
  authorName: string;
  createdAt: string;
  editedAt: string | null;
  reactions: ReactionCount[];
  canDelete: boolean;
  canEdit: boolean;
}
