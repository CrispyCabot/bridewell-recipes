import type { BookInput } from './bookInput.js';
import type { Photo } from './Photo.js';

export interface Book extends Omit<BookInput, 'coverPhoto'> {
  id: string;
  coverPhoto: Photo | null;
  createdById: string;
  createdByName: string;
  updatedAt: string;
}
