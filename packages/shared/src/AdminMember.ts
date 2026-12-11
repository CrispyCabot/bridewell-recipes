import type { Member } from './Member.js';

export interface AdminMember extends Member {
  invitePending: boolean;
}
