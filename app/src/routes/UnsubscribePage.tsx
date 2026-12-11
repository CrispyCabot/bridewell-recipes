import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import { ErrorNote } from '../components/ErrorNote.js';

const KIND_LABELS: Record<string, string> = {
  myRecipes: 'emails about your recipes',
  replies: 'emails about replies to you',
  monthlyDigest: 'the monthly email',
  everything: 'emails about every new recipe and comment',
};

export function UnsubscribePage() {
  const [params] = useSearchParams();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const started = useRef(false);
  const kind = params.get('kind') ?? '';

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api('/unsubscribe', { method: 'POST', body: { m: params.get('m'), t: params.get('t'), kind } })
      .then(() => setDone(true))
      .catch(setError);
  }, [params, kind]);

  return (
    <main className="page stack">
      <h1>Emails</h1>
      {done && <p>Done. You won't get {KIND_LABELS[kind] ?? 'those emails'} anymore. You can turn them back on in <Link to="/settings">Settings</Link>.</p>}
      <ErrorNote error={error} />
      {!done && error === null && <p className="muted">Turning them off...</p>}
    </main>
  );
}
