import { Stack } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import type { DnsStackProps } from './DnsStackProps.js';
import { siteNames } from './sites.js';
import { applyStandardTags } from './tags.js';
import { addSiteZone } from './zone.js';

export class DnsStack extends Stack {
  constructor(scope: Construct, id: string, props: DnsStackProps) {
    super(scope, id, props);
    applyStandardTags(this, siteNames(props.site).prefix);
    addSiteZone(this, props.site);
  }
}
