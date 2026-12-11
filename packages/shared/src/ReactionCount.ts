import type { ReactionKind } from './reactions.js';

export interface ReactionCount {
  kind: ReactionKind;
  names: string[];
  mine: boolean;
}
