export interface SessionItem {
  memberId: string;
  kind: 'web' | 'connector';
  createdAt: string;
  lastUsedAt: string;
  ttl: number;
}
