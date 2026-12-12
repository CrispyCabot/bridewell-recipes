import { z } from 'zod';
import { MAX_EXTRA_PHOTOS, MAX_SECTION_LENGTH, MAX_SHORT_TEXT_LENGTH, MAX_TITLE_LENGTH } from './limits.js';

export const PhotoKeySchema = z.string().regex(/^photos\/[a-z0-9-]+\.jpg$/);

export const RECIPE_TYPES = ['Appetizer', 'Entree', 'Side', 'Dessert', 'Snack', 'Breakfast', 'Drink'] as const;

const shortText = z.string().trim().max(MAX_SHORT_TEXT_LENGTH).default('');
const section = z.string().max(MAX_SECTION_LENGTH).default('');

export const RecipeInputSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TITLE_LENGTH),
  from: shortText,
  overview: section,
  type: z.enum(RECIPE_TYPES).or(z.literal('')).default(''),
  serves: shortText,
  prepTime: shortText,
  cookTime: shortText,
  ingredients: section,
  steps: section,
  equipment: section,
  notes: section,
  mainPhoto: PhotoKeySchema.nullable().default(null),
  extraPhotos: z.array(PhotoKeySchema).max(MAX_EXTRA_PHOTOS).default([]),
  ownerId: z.string().uuid().nullable().optional(),
});

export type RecipeInput = z.infer<typeof RecipeInputSchema>;

export const thumbKeyOf = (key: string) => key.replace(/\.jpg$/, '-thumb.jpg');
