import type { Book, Member, Me, ReactionCount, Recipe, RecipeComment, RecipeSummary } from '@br/shared';
import { bookTheme, REACTION_KINDS } from '@br/shared';
import type { BookItem } from './db/BookItem.js';
import type { CommentItem } from './db/CommentItem.js';
import type { MemberItem } from './db/MemberItem.js';
import type { ReactionItem } from './db/ReactionItem.js';
import type { RecipeItem } from './db/RecipeItem.js';
import { photoOf } from './photos.js';

export type Names = Map<string, string>;

const nameOf = (names: Names, id: string, fallback: string) => names.get(id) ?? fallback;
const ownerOf = (r: RecipeItem, names: Names) => (r.ownerId != null && names.has(r.ownerId) ? r.ownerId : null);

export function toMe(m: MemberItem): Me {
  return { id: m.id, name: m.name, email: m.email, role: m.role, notifications: m.notifications };
}

export function toMember(m: MemberItem): Member {
  return { id: m.id, name: m.name, email: m.email, role: m.role, createdAt: m.createdAt, joinedAt: m.joinedAt, lastSeenAt: m.lastSeenAt };
}

export function toRecipe(r: RecipeItem, names: Names): Recipe {
  return {
    id: r.id,
    title: r.title,
    from: r.from,
    overview: r.overview,
    type: r.type ?? '',
    serves: r.serves,
    prepTime: r.prepTime,
    cookTime: r.cookTime,
    ingredients: r.ingredients,
    steps: r.steps,
    equipment: r.equipment,
    notes: r.notes,
    mainPhoto: photoOf(r.mainPhoto),
    extraPhotos: r.extraPhotos.map((k) => photoOf(k)).filter((p) => p !== null),
    createdById: r.createdById,
    createdByName: nameOf(names, r.createdById, r.createdByName),
    ownerId: ownerOf(r, names),
    ownerName: names.get(ownerOf(r, names) ?? '') ?? null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    updatedByName: nameOf(names, r.updatedById, r.updatedByName),
  };
}

export function toSummary(r: RecipeItem, names: Names): RecipeSummary {
  return {
    id: r.id,
    title: r.title,
    from: r.from,
    type: r.type ?? '',
    overview: r.overview,
    ingredients: r.ingredients,
    mainPhoto: photoOf(r.mainPhoto),
    createdByName: nameOf(names, r.createdById, r.createdByName),
    updatedAt: r.updatedAt,
  };
}

export function reactionCounts(reactions: ReactionItem[], target: string, names: Names, viewerId: string): ReactionCount[] {
  return REACTION_KINDS.map((kind) => {
    const matching = reactions.filter((r) => r.target === target && r.kind === kind);
    return {
      kind,
      names: matching.map((r) => nameOf(names, r.memberId, r.memberName)),
      mine: matching.some((r) => r.memberId === viewerId),
    };
  });
}

export function toComment(c: CommentItem, reactions: ReactionItem[], names: Names, viewer: MemberItem): RecipeComment {
  return {
    id: c.id,
    kind: c.kind,
    text: c.text,
    photo: photoOf(c.photo),
    parentId: c.parentId,
    authorId: c.authorId,
    authorName: nameOf(names, c.authorId, c.authorName),
    createdAt: c.createdAt,
    editedAt: c.editedAt ?? null,
    reactions: reactionCounts(reactions, c.id, names, viewer.id),
    canDelete: viewer.role === 'admin' || viewer.id === c.authorId,
    canEdit: viewer.id === c.authorId,
  };
}

export function toBook(b: BookItem, names: Names): Book {
  return { ...b, ...bookTheme(b), coverPhoto: photoOf(b.coverPhoto), createdByName: nameOf(names, b.createdById, b.createdByName) };
}
