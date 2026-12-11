import type { SignInResult } from '@br/shared';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { EmailCodeSignIn } from './SignInPage.js';

export function InvitePage() {
  const { token = '' } = useParams();
  const { signedIn, me } = useAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api<SignInResult & { recipeId: string | null }>('/auth/invite', { method: 'POST', body: { token } })
      .then((result) => {
        signedIn(result.token, result.me);
        void navigate(result.recipeId === null ? '/?welcome=1' : `/recipes/${result.recipeId}`, { replace: true });
      })
      .catch(() => setFailed(true));
  }, [token, signedIn, navigate]);

  if (failed && me !== null) {
    return (
      <main className="page stack">
        <h1>You're already signed in</h1>
        <button className="button" onClick={() => void navigate('/')}>Go to the recipes</button>
      </main>
    );
  }
  if (failed) {
    return (
      <main className="page stack">
        <h1>This link has already been used</h1>
        <EmailCodeSignIn intro="Each invite link works once. Type your email and we will send you a code to sign in instead." />
      </main>
    );
  }
  return <p className="page muted">Signing you in...</p>;
}
