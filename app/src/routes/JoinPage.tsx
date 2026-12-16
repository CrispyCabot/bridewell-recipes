import type { JoinLinkInfo, SignInResult } from '@br/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { Loading } from '../components/Loading.js';
import { FAMILY_NAME } from '../site.js';

export function JoinPage() {
  const { token = '' } = useParams();
  const { signedIn, me } = useAuth();
  const navigate = useNavigate();
  const link = useQuery({ queryKey: ['join-link', token], queryFn: () => api<JoinLinkInfo>(`/join/${token}`), retry: false });
  const [form, setForm] = useState({ name: '', email: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function join() {
    setBusy(true);
    setError(null);
    try {
      const result = await api<SignInResult>(`/join/${token}`, { method: 'POST', body: form });
      signedIn(result.token, result.me);
      void navigate('/?welcome=1', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  if (me !== null) {
    return (
      <main className="page stack">
        <h1>You're already signed in</h1>
        <button className="button" onClick={() => void navigate('/')}>Go to the recipes</button>
      </main>
    );
  }
  if (link.isPending) return <Loading />;
  if (link.isError) {
    return (
      <main className="page stack">
        <h1>This link has expired</h1>
        <p>Ask someone in the family for a new one. Already joined? <Link to="/sign-in">Sign in</Link>.</p>
      </main>
    );
  }
  return (
    <main className="page stack">
      <h1>Join the {FAMILY_NAME} family recipes</h1>
      <p>{link.data.createdByName} invited you. Add your name and email to join.</p>
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); void join(); }}>
        <label className="field">Name<input required value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="field">Email<span className="hint">You use it to sign in on a new device.</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <ErrorNote error={error} />
        <button className="button" disabled={busy}>{busy ? 'Joining...' : 'Join'}</button>
      </form>
    </main>
  );
}
