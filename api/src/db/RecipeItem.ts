import type { RecipeInput } from '@br/shared';

export interface RecipeItem extends RecipeInput {
  id: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  updatedById: string;
  updatedByName: string;
  sample?: boolean;
}
