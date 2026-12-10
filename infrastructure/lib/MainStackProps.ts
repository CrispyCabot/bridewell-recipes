import type { StackProps } from 'aws-cdk-lib';

export interface MainStackProps extends StackProps {
  // Leave false until bridewell.me delegates the recipes subdomain, or the certificate can never validate.
  readonly useCustomDomain: boolean;
}
