import type { ReactionKind } from '@br/shared';

export interface ReactionItem {
  target: string;
  kind: ReactionKind;
  memberId: string;
  memberName: string;
}
