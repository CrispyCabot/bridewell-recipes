import type { StackProps } from 'aws-cdk-lib';
import type { SiteConfig } from './SiteConfig.js';

export interface DnsStackProps extends StackProps {
  readonly site: SiteConfig & { domain: string };
}
