import type { CommentKind, RecipeComment, ReactionCount } from '@br/shared';
import { useState } from 'react';
import { CommentForm } from './CommentForm.js';
import { ErrorNote } from './ErrorNote.js';
import { shortDate } from './names.js';
import { Reactions } from './Reactions.js';
import { useConfirm } from '../dialog/DialogContext.js';

interface Handlers {
  reply: (parentId: string, input: { kind: CommentKind; text: string; photo: string | null }) => Promise<void>;
  remove: (id: string) => void;
  edit: (id: string, text: string) => Promise<void>;
  react: (target: string, kind: ReactionCount['kind'], on: boolean) => void;
}

function EditComment({ comment, onSave, onDone }: { comment: RecipeComment; onSave: (text: string) => Promise<void>; onDone: () => void }) {
  const [text, setText] = useState(comment.text);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await onSave(text.trim());
      onDone();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <div className="stack card">
      <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      <ErrorNote error={error} />
      <div className="row">
        <button type="button" className="button" disabled={busy || (comment.kind === 'comment' && text.trim() === '')} onClick={() => void save()}>{busy ? 'Saving...' : 'Save'}</button>
        <button type="button" className="button quiet" onClick={onDone}>Cancel</button>
      </div>
    </div>
  );
}

function CommentItem({ comment, all, handlers }: { comment: RecipeComment; all: RecipeComment[]; handlers: Handlers }) {
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const confirm = useConfirm();
  const replies = all.filter((c) => c.parentId === comment.id);
  return (
    <div className="comment">
      <p className="small muted">
        <strong>{comment.authorName}</strong> {comment.kind === 'made' && <span className="made">made this</span>} · {shortDate(comment.createdAt)}{comment.editedAt !== null && ' · edited'}
      </p>
      {editing
        ? <EditComment comment={comment} onSave={(text) => handlers.edit(comment.id, text)} onDone={() => setEditing(false)} />
        : comment.text !== '' && <p style={{ whiteSpace: 'pre-wrap' }}>{comment.text}</p>}
      {comment.photo !== null && <a href={comment.photo.url} target="_blank" rel="noopener noreferrer"><img src={comment.photo.thumbUrl} alt={`${comment.authorName}'s photo`} /></a>}
      <div className="row">
        <Reactions counts={comment.reactions} onToggle={(kind, on) => handlers.react(comment.id, kind, on)} />
        <button type="button" className="button quiet small" onClick={() => setReplying(true)}>Reply</button>
        {comment.canEdit && !editing && <button type="button" className="button quiet small" onClick={() => setEditing(true)}>Edit</button>}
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
