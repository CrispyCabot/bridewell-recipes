/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_WEB_URL?: string;
  readonly VITE_PUSH_ENABLED?: string;
  readonly VITE_SITE_NAME?: string;
  readonly VITE_FAMILY_NAME?: string;
  readonly VITE_EMAIL_ENABLED?: string;
}
