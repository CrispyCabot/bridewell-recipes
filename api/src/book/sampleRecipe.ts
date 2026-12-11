import type { RecipeItem } from '../db/RecipeItem.js';

export const SAMPLE_RECIPE: RecipeItem = {
  id: '00000000-0000-4000-8000-000000000000',
  title: 'Sample Sugar Cookies',
  from: 'Grandma',
  overview: 'Pick a recipe above to see it here instead.',
  type: 'Dessert',
  serves: '24 cookies',
  prepTime: '20 minutes',
  cookTime: '10 minutes',
  equipment: 'Stand mixer\nCookie sheet',
  ingredients: '2 cups flour\n1 cup sugar\n2 eggs\n1 stick butter, softened\n1 tsp vanilla',
  steps: 'Cream the butter and sugar.\nBeat in the eggs and vanilla.\nStir in the flour.\nBake at 350 F for 10 minutes.',
  notes: 'Chill the dough for an hour if it feels sticky.',
  mainPhoto: null,
  extraPhotos: [],
  createdById: '',
  createdByName: '',
  createdAt: '',
  updatedAt: '',
  updatedById: '',
  updatedByName: '',
};
