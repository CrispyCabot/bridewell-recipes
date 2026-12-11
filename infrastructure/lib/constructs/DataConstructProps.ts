import type { SiteNames } from '../SiteNames.js';

export interface DataConstructProps {
  readonly names: SiteNames;
  readonly uploadOrigins: string[];
}
