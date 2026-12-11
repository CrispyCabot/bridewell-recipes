import type { StackProps } from 'aws-cdk-lib';
import type { SiteConfig } from './SiteConfig.js';

export interface BootstrapStackProps extends StackProps {
  readonly githubOwner: string;
  readonly githubRepo: string;
  readonly githubOwnerId: string;
  readonly githubRepoId: string;
  readonly zoneSite: (SiteConfig & { domain: string }) | undefined;
}
