import type { Me } from './Me.js';

export interface SignInResult {
  token: string;
  me: Me;
}
