export interface InviteItem {
  memberId: string;
  recipeId: string | null;
  expiresAt: string;
  ttl: number;
}
