import { execFileSync } from 'node:child_process';
import { getSite, siteNames } from '../infrastructure/lib/sites.js';

export const currentSite = () => getSite(process.env.SITE ?? 'bridewell');

export function stackOutputs(stack = siteNames(currentSite()).stack): Record<string, string> {
  try {
    const raw = execFileSync(
      'aws',
      ['cloudformation', 'describe-stacks', '--stack-name', stack, '--query', 'Stacks[0].Outputs', '--output', 'json'],
      { encoding: 'utf8' },
    );
    return Object.fromEntries((JSON.parse(raw) as { OutputKey: string; OutputValue: string }[]).map((o) => [o.OutputKey, o.OutputValue]));
  } catch {
    console.error('Could not read the stack outputs. Run `aws login`, then retry.');
    process.exit(1);
  }
}

// Points the API code at the live site, so links it prints open the real site.
export function useLiveStack(): void {
  const site = currentSite();
  const names = siteNames(site);
  const o = stackOutputs(names.stack);
  Object.assign(process.env, {
    SITE_ID: names.prefix,
    SITE_NAME: names.siteName,
    FAMILY_NAME: site.familyName,
    TABLE_NAME: o.TableName,
    PHOTOS_BUCKET: o.PhotosBucketName,
    WEB_ORIGIN: o.WebUrl,
    API_ORIGIN: o.ApiUrl,
  });
}
