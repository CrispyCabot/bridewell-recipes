import { useRef, useState } from 'react';
import { errorText } from '../api/client.js';
import type { PhotoChoice } from './PhotoChoice.js';
import { uploadPhoto } from './upload.js';

export function PhotoButton({ label, multiple = false, onAdded }: { label: string; multiple?: boolean; onAdded: (photos: PhotoChoice[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function chosen(files: FileList | null) {
    if (files === null || files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const added: PhotoChoice[] = [];
      for (const file of Array.from(files)) added.push(await uploadPhoto(file));
      onAdded(added);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
      if (input.current !== null) input.current.value = '';
    }
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden onChange={(e) => void chosen(e.target.files)} />
      <button type="button" className="button secondary" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? 'Adding photo...' : label}
      </button>
      {error !== null && <p className="error">{error}</p>}
    </div>
  );
}
