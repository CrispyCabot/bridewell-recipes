import { CfnOutput, Fn, RemovalPolicy, Stack, Tags } from 'aws-cdk-lib';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import type { SiteConfig } from './SiteConfig.js';
import { siteNames } from './sites.js';

// Kept outside the main stack so the name servers exist, and can be handed to the parent domain, before the first deploy.
export function addSiteZone(stack: Stack, site: SiteConfig & { domain: string }): void {
  const names = siteNames(site);
  const [host, ...parent] = site.domain.split('.');
  const parentDomain = parent.join('.');

  const zone = new route53.PublicHostedZone(stack, 'Zone', {
    zoneName: site.domain,
    comment: `${names.siteName}, delegated from ${parentDomain}`,
  });
  zone.applyRemovalPolicy(RemovalPolicy.RETAIN);
  Tags.of(zone).add('component', 'dns');

  new ssm.StringParameter(stack, 'ZoneIdParameter', {
    parameterName: names.zoneIdParameter,
    stringValue: zone.hostedZoneId,
    description: `Route 53 hosted zone for ${site.domain}`,
  });

  new CfnOutput(stack, 'HostedZoneId', { value: zone.hostedZoneId });
  new CfnOutput(stack, 'ZoneNameServers', {
    description: `NS records for host "${host}" in the ${parentDomain} DNS`,
    value: Fn.join(',', zone.hostedZoneNameServers ?? []),
  });
}
