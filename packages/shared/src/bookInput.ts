import { z } from 'zod';
import { MAX_BOOK_RECIPES, MAX_NAME_LENGTH, MAX_SECTION_LENGTH, MAX_TITLE_LENGTH } from './limits.js';
import { BookBorderSchema, BookColorSchema, BookFontSchema, DEFAULT_BOOK_COLOR } from './bookTheme.js';
import { PhotoKeySchema } from './recipeInput.js';

export const BOOK_SECTIONS = ['photos', 'overview', 'quickFacts', 'equipment', 'notes', 'comments'] as const;
export const BookSectionSchema = z.enum(BOOK_SECTIONS);
export type BookSection = z.infer<typeof BookSectionSchema>;

export const BOOK_SECTION_LABELS: Record<BookSection, string> = {
  photos: 'Photos',
  overview: 'Overview',
  quickFacts: 'Serves and times',
  equipment: 'Tools and equipment',
  notes: 'Notes and tips',
  comments: 'Up to 3 comments per recipe',
};

export const BookSortSchema = z.enum(['custom', 'person', 'title']);
export type BookSort = z.infer<typeof BookSortSchema>;

export const BookInputSchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  recipeIds: z.array(z.string().uuid()).max(MAX_BOOK_RECIPES),
  sort: BookSortSchema.default('custom'),
  sections: z.array(BookSectionSchema).default(['photos', 'overview', 'quickFacts', 'notes']),
  coverTitle: z.string().trim().max(MAX_TITLE_LENGTH).default('The Bridewell Family Cookbook'),
  coverPhoto: PhotoKeySchema.nullable().default(null),
  coverYear: z.string().trim().max(10).default(''),
  tableOfContents: z.boolean().default(true),
  newPagePerRecipe: z.boolean().default(true),
  dedication: z.string().max(MAX_SECTION_LENGTH).default(''),
  font: BookFontSchema.default('classic'),
  border: BookBorderSchema.default('none'),
  color: BookColorSchema.default(DEFAULT_BOOK_COLOR),
});

export type BookInput = z.infer<typeof BookInputSchema>;
