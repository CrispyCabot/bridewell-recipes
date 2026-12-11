import { REACTION_LABELS, type ReactionCount } from '@br/shared';

const EMOJI: Record<ReactionCount['kind'], string> = { heart: '❤️', yum: '\u{1F60B}', laugh: '\u{1F602}' };

export function Reactions({ counts, onToggle }: { counts: ReactionCount[]; onToggle: (kind: ReactionCount['kind'], on: boolean) => void }) {
  return (
    <div className="reactions">
      {counts.map((r) => (
        <button
          key={r.kind}
          type="button"
          className={r.mine ? 'reaction mine' : 'reaction'}
          title={r.names.length > 0 ? r.names.join(', ') : REACTION_LABELS[r.kind]}
          aria-pressed={r.mine}
          onClick={() => onToggle(r.kind, !r.mine)}
        >
          {EMOJI[r.kind]} {REACTION_LABELS[r.kind]}{r.names.length > 0 ? ` ${r.names.length}` : ''}
        </button>
      ))}
    </div>
  );
}
