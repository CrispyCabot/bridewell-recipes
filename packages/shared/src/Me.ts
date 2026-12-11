import type { MemberRole } from './memberInput.js';
import type { NotificationSettings } from './notificationSettings.js';

export interface Me {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  notifications: NotificationSettings;
}
