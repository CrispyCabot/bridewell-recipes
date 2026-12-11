import type { MemberItem } from './db/MemberItem.js';

export interface AuthedEnv {
  Variables: { member: MemberItem; sessionToken: string };
}
