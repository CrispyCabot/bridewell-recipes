export interface SiteConfig {
  readonly id: string;
  readonly familyName: string;
  readonly siteName?: string;
  readonly domain: string | null;
  readonly useCustomDomain: boolean;
  readonly zoneInBootstrapStack: boolean;
  readonly android: boolean;
}
