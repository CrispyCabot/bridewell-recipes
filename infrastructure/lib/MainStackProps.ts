import type { StackProps } from 'aws-cdk-lib';
import type { SiteConfig } from './SiteConfig.js';

export interface MainStackProps extends StackProps {
  readonly site: SiteConfig;
  // The Firebase service account JSON lives in this Secrets Manager secret once Android push is set up.
  readonly firebaseSecretName?: string | undefined;
}
