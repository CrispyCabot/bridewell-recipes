import type { BookItem } from '../db/BookItem.js';
import type { CommentItem } from '../db/CommentItem.js';
import type { RecipeItem } from '../db/RecipeItem.js';

export interface BookContent {
  book: BookItem;
  recipes: RecipeItem[];
  comments: Map<string, CommentItem[]>;
  names: Map<string, string>;
  images: Map<string, string>;
}
