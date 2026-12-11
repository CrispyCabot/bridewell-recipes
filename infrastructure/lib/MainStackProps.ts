import type { StackProps } from 'aws-cdk-lib';

export interface MainStackProps extends StackProps {
  // Leave false until bridewell.me delegates the recipes subdomain, or the certificate can never validate.
  readonly useCustomDomain: boolean;
  // The Firebase service account JSON lives in this Secrets Manager secret once Android push is set up.
  readonly firebaseSecretName?: string | undefined;
}
