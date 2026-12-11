import { deleteComment, listComments } from './db/comments.js';
import { deleteRecipe, listRecipes } from './db/recipes.js';

export async function deleteContentBy(memberId: string): Promise<void> {
  for (const recipe of await listRecipes()) {
    if (recipe.createdById === memberId) {
      await deleteRecipe(recipe.id);
      continue;
    }
    for (const comment of await listComments(recipe.id)) {
      if (comment.authorId === memberId) await deleteComment(recipe.id, comment.id);
    }
  }
}
