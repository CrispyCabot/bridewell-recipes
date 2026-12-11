import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import { useMe } from '../auth/AuthContext.js';
import { ErrorNote } from '../components/ErrorNote.js';

export function ConnectPage() {
  const me = useMe();
  const [params] = useSearchParams();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const redirectUri = params.get('redirect_uri') ?? '';
  const codeChallenge = params.get('code_challenge') ?? '';
  const state = params.get('state');
  const host = (() => {
    try {
      return new URL(redirectUri).host;
    } catch {
      return '';
    }
  })();

  async function approve() {
    setBusy(true);
    setError(null);
    try {
      const { redirectTo } = await api<{ redirectTo: string }>('/oauth/approve', {
        method: 'POST',
        body: { redirectUri, codeChallenge, ...(state === null ? {} : { state }) },
      });
      window.location.assign(redirectTo);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  if (redirectUri === '' || codeChallenge === '') return <main className="page"><p>This link is missing some details. Start again from your AI assistant.</p></main>;

  return (
    <main className="page stack">
      <h1>Connect your AI assistant?</h1>
      <p>An assistant at <strong>{host}</strong> wants to read and add family recipes as {me.name}.</p>
      <p className="small muted">It can search recipes, add new ones, change ones you added and leave comments. You can stop it any time by removing the connector in your assistant.</p>
      <ErrorNote error={error} />
      <div className="row">
        <button type="button" className="button" disabled={busy} onClick={() => void approve()}>Allow</button>
        <button type="button" className="button quiet" onClick={() => window.history.back()}>Cancel</button>
      </div>
    </main>
  );
}
