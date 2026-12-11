import type { Photo } from './Photo.js';
import type { RecipeInput } from './recipeInput.js';

export interface RecipeSummary {
  id: string;
  title: string;
  from: string;
  type: RecipeInput['type'];
  overview: string;
  ingredients: string;
  mainPhoto: Photo | null;
  createdByName: string;
  updatedAt: string;
}
