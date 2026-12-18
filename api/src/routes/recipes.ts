import { CommentEditSchema, CommentInputSchema, ReactionInputSchema, RecipeInputSchema, recipeSearchText, type RecipeInput } from '@br/shared';
import type { Hono } from 'hono';
import type { AuthedEnv } from '../AuthedEnv.js';
import { canEditRecipe, canManage, requireMember } from '../auth.js';
import { recordActivity } from '../db/activity.js';
import { addComment, deleteComment, editComment, getComment, listComments, listReactions, RECIPE_TARGET, setReaction } from '../db/comments.js';
import { getMember, memberNames } from '../db/members.js';
import type { RecipeItem } from '../db/RecipeItem.js';
import { createRecipe, deleteRecipe, getRecipe, listRecipes, saveRecipe } from '../db/recipes.js';
import { ApiError, notFound } from '../errors.js';
import type { MemberItem } from '../db/MemberItem.js';
import { notifyComment, notifyNewRecipe } from '../notify/notify.js';
import { reactionCounts, toComment, toRecipe, toSummary } from '../views.js';

const matches = (r: RecipeItem, words: string[]) => {
  const haystack = recipeSearchText([r.title, r.from, r.type ?? '', r.overview, r.ingredients, r.notes, r.createdByName]);
  return words.every((w) => haystack.includes(w));
};

async function checkOwner(input: RecipeInput): Promise<RecipeInput> {
  if (input.ownerId != null && (await getMember(input.ownerId)) === null) throw new ApiError(400, 'bad_owner', 'That person is no longer on the site');
  return input;
}

async function recipeOr404(id: string): Promise<RecipeItem> {
  const recipe = await getRecipe(id);
  if (recipe === null) throw new ApiError(404, 'not_found', 'That recipe is gone');
  return recipe;
}

export async function recipeDetail(recipe: RecipeItem, viewer: MemberItem) {
  const [names, comments, reactions] = await Promise.all([memberNames(), listComments(recipe.id), listReactions(recipe.id)]);
  const madeBy = [...new Set(comments.filter((c) => c.kind === 'made').map((c) => names.get(c.authorId) ?? c.authorName))];
  return {
    recipe: toRecipe(recipe, names),
    comments: comments.map((c) => toComment(c, reactions, names, viewer)),
    reactions: reactionCounts(reactions, RECIPE_TARGET, names, viewer.id),
    madeBy,
    canEdit: canEditRecipe(viewer, recipe),
  };
}

export function registerRecipeRoutes(app: Hono<AuthedEnv>): void {
  app.use('/recipes', requireMember);
  app.use('/recipes/*', requireMember);

  app.get('/recipes', async (c) => {
    const words = (c.req.query('q') ?? '').toLowerCase().split(/\s+/).filter((w) => w !== '');
    const from = c.req.query('from');
    const [recipes, names] = await Promise.all([listRecipes(), memberNames()]);
    const found = recipes
      .filter((r) => matches(r, words) && (from === undefined || r.from === from))
      .sort((a, b) => a.title.localeCompare(b.title));
    return c.json({ recipes: found.map((r) => toSummary(r, names)) });
  });

  app.post('/recipes', async (c) => {
    const input = await checkOwner(RecipeInputSchema.parse(await c.req.json()));
    const member = c.get('member');
    const recipe = await createRecipe(input, member);
    await recordActivity({ kind: 'recipe', recipeId: recipe.id, recipeTitle: recipe.title, actorId: member.id, actorName: member.name });
    await notifyNewRecipe(recipe);
    return c.json({ recipe: toRecipe(recipe, await memberNames()) }, 201);
  });

  app.get('/recipes/:id', async (c) => {
    const recipe = await getRecipe(c.req.param('id'));
    if (recipe === null) return notFound(c);
    return c.json(await recipeDetail(recipe, c.get('member')));
  });

  app.put('/recipes/:id', async (c) => {
    const recipe = await recipeOr404(c.req.param('id'));
    if (!canEditRecipe(c.get('member'), recipe)) throw new ApiError(403, 'forbidden', 'Only the person who added it or its owner can change it');
    const { ownerId, ...input } = await checkOwner(RecipeInputSchema.parse(await c.req.json()));
    const changes = canManage(c.get('member'), recipe.createdById) && ownerId !== undefined ? { ...input, ownerId } : input;
    const saved = await saveRecipe(recipe, changes, c.get('member'));
    return c.json({ recipe: toRecipe(saved, await memberNames()) });
  });

  app.delete('/recipes/:id', async (c) => {
    const recipe = await recipeOr404(c.req.param('id'));
    if (!canEditRecipe(c.get('member'), recipe)) throw new ApiError(403, 'forbidden', 'Only the person who added it or its owner can remove it');
    await deleteRecipe(recipe.id);
    return c.body(null, 204);
  });

  app.post('/recipes/:id/comments', async (c) => {
    const recipe = await recipeOr404(c.req.param('id'));
    const input = CommentInputSchema.parse(await c.req.json());
    if (input.parentId !== null && (await getComment(recipe.id, input.parentId)) === null) {
      throw new ApiError(404, 'not_found', 'That comment is gone');
    }
    const member = c.get('member');
    const comment = await addComment(recipe.id, input, member);
    await recordActivity({ kind: comment.kind, recipeId: recipe.id, recipeTitle: recipe.title, actorId: member.id, actorName: member.name });
    await notifyComment(recipe, comment);
    return c.json({ comment: toComment(comment, [], await memberNames(), member) }, 201);
  });

  app.patch('/recipes/:id/comments/:commentId', async (c) => {
    const comment = await getComment(c.req.param('id'), c.req.param('commentId'));
    if (comment === null) return notFound(c);
    const member = c.get('member');
    if (member.id !== comment.authorId) throw new ApiError(403, 'forbidden', 'You can only edit your own comments');
    const { text } = CommentEditSchema.parse(await c.req.json());
    if (comment.kind === 'comment' && text === '') throw new ApiError(400, 'empty_comment', 'A comment needs some text');
    const [names, reactions] = await Promise.all([memberNames(), listReactions(comment.recipeId)]);
    return c.json({ comment: toComment(await editComment(comment, text), reactions, names, member) });
  });

  app.delete('/recipes/:id/comments/:commentId', async (c) => {
    const comment = await getComment(c.req.param('id'), c.req.param('commentId'));
    if (comment === null) return notFound(c);
    if (!canManage(c.get('member'), comment.authorId)) throw new ApiError(403, 'forbidden', 'You can only remove your own comments');
    await deleteComment(comment.recipeId, comment.id);
    return c.body(null, 204);
  });

  app.put('/recipes/:id/reactions', async (c) => {
    const recipe = await recipeOr404(c.req.param('id'));
    const input = ReactionInputSchema.parse(await c.req.json());
    if (input.target !== RECIPE_TARGET && (await getComment(recipe.id, input.target)) === null) return notFound(c);
    await setReaction(recipe.id, input.target, input.kind, c.get('member'), input.on);
    return c.body(null, 204);
  });
}
