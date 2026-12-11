import type { Me } from '@br/shared';

export interface AuthValue {
  me: Me | null;
  loading: boolean;
  signedIn: (token: string, me: Me) => void;
  setMe: (me: Me) => void;
  signOut: () => Promise<void>;
}
