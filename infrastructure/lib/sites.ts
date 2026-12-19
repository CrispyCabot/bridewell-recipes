import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { SiteConfig } from './SiteConfig.js';
import type { SiteNames } from './SiteNames.js';

const pascal = (id: string) => id.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');

export function siteNames(site: SiteConfig): SiteNames {
  const prefix = `${site.id}-recipes`;
  const stack = `${pascal(site.id)}Recipes`;
  return {
    prefix,
    stack,
    dnsStack: `${stack}Dns`,
    table: stack,
    siteName: site.siteName ?? `${site.familyName} Family Recipes`,
    zoneIdParameter: `/${prefix}/dns/hosted-zone-id`,
  };
}

function check(site: SiteConfig): SiteConfig {
  if (!/^[a-z][a-z0-9-]*$/.test(site.id)) throw new Error(`sites.json: id "${site.id}" must be lowercase letters, digits and dashes`);
  if (site.useCustomDomain && site.domain === null) throw new Error(`sites.json: ${site.id} turns on useCustomDomain without a domain`);
  if (site.zoneInBootstrapStack && site.domain === null) throw new Error(`sites.json: ${site.id} keeps its zone in the bootstrap stack without a domain`);
  return site;
}

export const SITES: SiteConfig[] = (JSON.parse(readFileSync(fileURLToPath(new URL('../../sites.json', import.meta.url)), 'utf8')) as SiteConfig[]).map(check);

export function getSite(id: string): SiteConfig {
  const site = SITES.find((s) => s.id === id);
  if (site === undefined) throw new Error(`No site "${id}" in sites.json. Sites: ${SITES.map((s) => s.id).join(', ')}`);
  return site;
}
