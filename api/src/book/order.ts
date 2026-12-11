import type { BookSort } from '@br/shared';
import type { RecipeItem } from '../db/RecipeItem.js';

export function orderRecipes(recipes: RecipeItem[], ids: string[], sort: BookSort): RecipeItem[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const chosen = ids.map((id) => byId.get(id)).filter((r) => r !== undefined);
  if (sort === 'title') return [...chosen].sort((a, b) => a.title.localeCompare(b.title));
  if (sort === 'person') return [...chosen].sort((a, b) => a.from.localeCompare(b.from) || a.title.localeCompare(b.title));
  return chosen;
}
