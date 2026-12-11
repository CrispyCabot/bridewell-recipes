import type { AppConfig } from './AppConfig.js';

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  const env = import.meta.env;
  if (env.VITE_API_URL === undefined || env.VITE_API_URL === '') {
    throw new Error('Missing VITE_API_URL. Run `npm run dev:env` for local development.');
  }
  cached ??= {
    apiUrl: env.VITE_API_URL.replace(/\/$/, ''),
    webUrl: (env.VITE_WEB_URL || window.location.origin).replace(/\/$/, ''),
  };
  return cached;
}

export const PRIVACY_POLICY_URL = 'https://chrisbridewell.dev/privacy';
