import { createContext, useContext } from 'react';
import type { AuthValue } from './AuthValue.js';

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (value === null) throw new Error('useAuth outside AuthProvider');
  return value;
}

export function useMe() {
  const { me } = useAuth();
  if (me === null) throw new Error('useMe needs a signed-in member');
  return me;
}
