import type { SignInResult } from '@br/shared';
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { EMAIL_ENABLED } from '../site.js';

export function safeNext(next: string | null): string {
  return next !== null && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export function EmailCodeSignIn({ intro }: { intro?: string }) {
  if (!EMAIL_ENABLED) return <p className="card">Ask a family admin for a new sign-in link.</p>;
  return <EmailCodeForm intro={intro} />;
}

function EmailCodeForm({ intro }: { intro?: string | undefined }) {
  const { signedIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function sendCode() {
    setBusy(true);
    setError(null);
    try {
      await api('/auth/code', { method: 'POST', body: { email } });
      setSent(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      const result = await api<SignInResult>('/auth/code/verify', { method: 'POST', body: { email, code } });
      signedIn(result.token, result.me);
      void navigate(safeNext(params.get('next')), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (!sent) {
    return (
      <form className="stack card" onSubmit={(e) => { e.preventDefault(); void sendCode(); }}>
        <p>{intro ?? 'Type your email and we will send you a 6-digit code. No password needed.'}</p>
        <label className="field">
          Your email
          <input type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <ErrorNote error={error} />
        <button className="button wide" disabled={busy || email.trim() === ''}>{busy ? 'Sending...' : 'Email me a code'}</button>
      </form>
    );
  }

  return (
    <form className="stack card" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
      <p>If {email} is on the family list, a code is on its way. It can take a minute. Check spam if you don't see it.</p>
      <label className="field">
        The 6-digit code
        <input className="code-input" autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      </label>
      <ErrorNote error={error} />
      <button className="button wide" disabled={busy || code.length !== 6}>{busy ? 'Checking...' : 'Sign in'}</button>
      <button type="button" className="button quiet wide" onClick={() => { setSent(false); setCode(''); }}>Use a different email</button>
    </form>
  );
}

export function SignInPage() {
  const { me } = useAuth();
  const [params] = useSearchParams();
  if (me !== null) return <Navigate to={safeNext(params.get('next'))} replace />;
  return (
    <main className="page stack">
      <h1>Welcome to the family recipes</h1>
      <EmailCodeSignIn />
      <p className="muted small">Not on the list yet? Ask whoever runs the family site to add you.</p>
    </main>
  );
}
