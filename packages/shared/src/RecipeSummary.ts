import type { Photo } from './Photo.js';

export interface RecipeSummary {
  id: string;
  title: string;
  from: string;
  overview: string;
  ingredients: string;
  mainPhoto: Photo | null;
  createdByName: string;
  updatedAt: string;
}
