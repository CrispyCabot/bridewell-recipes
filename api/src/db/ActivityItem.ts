export interface ActivityItem {
  kind: 'recipe' | 'comment' | 'made';
  recipeId: string;
  recipeTitle: string;
  actorId: string;
  actorName: string;
  at: string;
}
