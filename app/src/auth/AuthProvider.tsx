import type { Me } from '@br/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { forgetPhone } from '../push.js';
import { AuthContext } from './AuthContext.js';
import type { AuthValue } from './AuthValue.js';
import { clearSessionToken, saveSessionToken, sessionToken } from './session.js';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(sessionToken() !== null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (sessionToken() === null) return;
    api<{ me: Me }>('/me')
      .then((res) => setMe(res.me))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const signedIn = useCallback((token: string, next: Me) => {
    saveSessionToken(token);
    setMe(next);
  }, []);

  const signOut = useCallback(async () => {
    await forgetPhone().catch(() => undefined);
    await api('/auth/sign-out', { method: 'POST' }).catch(() => undefined);
    clearSessionToken();
    queryClient.clear();
    setMe(null);
  }, [queryClient]);

  const value = useMemo<AuthValue>(() => ({ me, loading, signedIn, setMe, signOut }), [me, loading, signedIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
