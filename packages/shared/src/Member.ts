import type { MemberRole } from './memberInput.js';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  createdAt: string;
  joinedAt: string | null;
  lastSeenAt: string | null;
}
