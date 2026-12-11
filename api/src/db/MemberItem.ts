import type { MemberRole, NotificationSettings } from '@br/shared';

export interface MemberItem {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  createdAt: string;
  joinedAt: string | null;
  lastSeenAt: string | null;
  notifications: NotificationSettings;
  unsubscribeToken: string;
  inviteHash: string | null;
}
