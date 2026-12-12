import type { CommentItem } from '../db/CommentItem.js';
import { getComment } from '../db/comments.js';
import { listMembers } from '../db/members.js';
import type { RecipeItem } from '../db/RecipeItem.js';
import { deliver } from './deliver.js';

const quote = (text: string) => (text.length > 300 ? `"${text.slice(0, 300)}..."` : `"${text}"`);

async function safely(work: () => Promise<void>): Promise<void> {
  await work().catch((err: unknown) => console.error('notification failed', err));
}

export async function notifyNewRecipe(recipe: RecipeItem): Promise<void> {
  await safely(async () => {
    const members = await listMembers();
    for (const m of members.filter((m) => m.id !== recipe.createdById && m.notifications.everything)) {
      await deliver(m, 'everything', `${recipe.createdByName} added ${recipe.title}`, [
        `${recipe.createdByName} just added a new recipe: ${recipe.title}.`,
      ], recipe.id);
    }
  });
}

export async function notifyComment(recipe: RecipeItem, comment: CommentItem): Promise<void> {
  await safely(async () => {
    const members = await listMembers();
    const done = new Set([comment.authorId]);
    const who = comment.authorName;
    const said = comment.text === '' ? [] : [quote(comment.text)];

    const owner = members.find((m) => m.id === (recipe.ownerId ?? recipe.createdById));
    if (owner !== undefined && !done.has(owner.id) && owner.notifications.myRecipes) {
      done.add(owner.id);
      const subject = comment.kind === 'made' ? `${who} made your ${recipe.title}` : `${who} commented on your ${recipe.title}`;
      await deliver(owner, 'myRecipes', subject, [subject + '.', ...said], recipe.id);
    }

    if (comment.parentId !== null) {
      const parent = await getComment(recipe.id, comment.parentId);
      const parentAuthor = members.find((m) => m.id === parent?.authorId);
      if (parentAuthor !== undefined && !done.has(parentAuthor.id) && parentAuthor.notifications.replies) {
        done.add(parentAuthor.id);
        const subject = `${who} replied to you on ${recipe.title}`;
        await deliver(parentAuthor, 'replies', subject, [subject + '.', ...said], recipe.id);
      }
    }

    for (const m of members.filter((m) => !done.has(m.id) && m.notifications.everything)) {
      const subject = comment.kind === 'made' ? `${who} made ${recipe.title}` : `${who} commented on ${recipe.title}`;
      await deliver(m, 'everything', subject, [subject + '.', ...said], recipe.id);
    }
  });
}
