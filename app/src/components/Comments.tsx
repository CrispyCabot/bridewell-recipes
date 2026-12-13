import type { CommentKind, RecipeComment, ReactionCount } from '@br/shared';
import { useState } from 'react';
import { CommentForm } from './CommentForm.js';
import { shortDate } from './names.js';
import { Reactions } from './Reactions.js';
import { useConfirm } from '../dialog/DialogContext.js';

interface Handlers {
  reply: (parentId: string, input: { kind: CommentKind; text: string; photo: string | null }) => Promise<void>;
  remove: (id: string) => void;
  react: (target: string, kind: ReactionCount['kind'], on: boolean) => void;
}

function CommentItem({ comment, all, handlers }: { comment: RecipeComment; all: RecipeComment[]; handlers: Handlers }) {
  const [replying, setReplying] = useState(false);
  const confirm = useConfirm();
  const replies = all.filter((c) => c.parentId === comment.id);
  return (
    <div className="comment">
      <p className="small muted">
        <strong>{comment.authorName}</strong> {comment.kind === 'made' && <span className="made">made this</span>} · {shortDate(comment.createdAt)}
      </p>
      {comment.text !== '' && <p style={{ whiteSpace: 'pre-wrap' }}>{comment.text}</p>}
      {comment.photo !== null && <a href={comment.photo.url} target="_blank" rel="noopener noreferrer"><img src={comment.photo.thumbUrl} alt={`${comment.authorName}'s photo`} /></a>}
      <div className="row">
        <Reactions counts={comment.reactions} onToggle={(kind, on) => handlers.react(comment.id, kind, on)} />
        <button type="button" className="button quiet small" onClick={() => setReplying(true)}>Reply</button>
        {comment.canDelete && (
          <button type="button" className="button quiet small" onClick={() => void confirm({ title: 'Remove this comment?', confirmLabel: 'Remove comment', danger: true }).then((ok) => ok && handlers.remove(comment.id))}>Remove</button>
        )}
      </div>
      {replying && (
        <CommentForm
          kind="comment"
          placeholder={`Reply to ${comment.authorName}`}
          submitLabel="Post reply"
          onCancel={() => setReplying(false)}
          onSubmit={async (input) => {
            await handlers.reply(comment.id, input);
            setReplying(false);
          }}
        />
      )}
      {replies.length > 0 && (
        <div className="replies">
          {replies.map((r) => <CommentItem key={r.id} comment={r} all={all} handlers={handlers} />)}
        </div>
      )}
    </div>
  );
}

export function Comments({ comments, handlers }: { comments: RecipeComment[]; handlers: Handlers }) {
  const known = new Set(comments.map((c) => c.id));
  const top = comments.filter((c) => c.parentId === null || !known.has(c.parentId));
  return <div>{top.map((c) => <CommentItem key={c.id} comment={c} all={comments} handlers={handlers} />)}</div>;
}
