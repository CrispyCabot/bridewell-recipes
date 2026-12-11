import type { BookInput } from '@br/shared';

export interface BookItem extends BookInput {
  id: string;
  createdById: string;
  createdByName: string;
  updatedAt: string;
}
