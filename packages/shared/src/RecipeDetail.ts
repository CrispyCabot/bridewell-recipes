import type { ReactionCount } from './ReactionCount.js';
import type { Recipe } from './Recipe.js';
import type { RecipeComment } from './RecipeComment.js';

export interface RecipeDetail {
  recipe: Recipe;
  comments: RecipeComment[];
  reactions: ReactionCount[];
  madeBy: string[];
  canEdit: boolean;
}
