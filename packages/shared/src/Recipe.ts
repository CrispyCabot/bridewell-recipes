import type { Photo } from './Photo.js';
import type { RecipeInput } from './recipeInput.js';

export interface Recipe {
  id: string;
  title: string;
  from: string;
  overview: string;
  type: RecipeInput['type'];
  serves: string;
  prepTime: string;
  cookTime: string;
  ingredients: string;
  steps: string;
  equipment: string;
  notes: string;
  mainPhoto: Photo | null;
  extraPhotos: Photo[];
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  updatedByName: string;
}
