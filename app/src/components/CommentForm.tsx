import type { CommentKind } from '@br/shared';
import { useState } from 'react';
import { PhotoButton } from '../photos/PhotoButton.js';
import type { PhotoChoice } from '../photos/PhotoChoice.js';
import { ErrorNote } from './ErrorNote.js';

export function CommentForm({
  kind,
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  kind: CommentKind;
  placeholder: string;
  submitLabel: string;
  onSubmit: (input: { kind: CommentKind; text: string; photo: string | null }) => Promise<void>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<PhotoChoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ kind, text: text.trim(), photo: photo?.key ?? null });
      setText('');
      setPhoto(null);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack card">
      <textarea rows={3} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} />
      {kind === 'made' && (
        photo === null
          ? <PhotoButton label="Add a photo of yours" onAdded={(p) => setPhoto(p[0] ?? null)} />
          : <div className="thumb"><img src={photo.preview} alt="Your photo" /><button type="button" className="button quiet small" onClick={() => setPhoto(null)}>Remove photo</button></div>
      )}
      <ErrorNote error={error} />
      <div className="row">
        <button type="button" className="button" disabled={busy || (kind === 'comment' && text.trim() === '')} onClick={() => void submit()}>
          {busy ? 'Saving...' : submitLabel}
        </button>
        {onCancel !== undefined && <button type="button" className="button quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}
