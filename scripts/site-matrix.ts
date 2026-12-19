import { SITES, siteNames } from '../infrastructure/lib/sites.js';

const sites = SITES.map((site) => {
  const names = siteNames(site);
  return {
    id: site.id,
    familyName: site.familyName,
    siteName: names.siteName,
    stack: names.stack,
    dnsStack: site.domain !== null && !site.zoneInBootstrapStack ? names.dnsStack : '',
    emailEnabled: site.useCustomDomain,
    android: site.android,
  };
});
const android = sites.filter((s) => s.android);
if (android.length > 1) throw new Error('sites.json: only one site can build the Android app');

console.log(`sites=${JSON.stringify(sites)}`);
console.log(`android_stack=${android[0]?.stack ?? ''}`);
console.log(`android_family=${android[0]?.familyName ?? ''}`);
