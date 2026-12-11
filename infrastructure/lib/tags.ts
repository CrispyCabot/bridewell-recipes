import { Tags } from 'aws-cdk-lib';
import type { Construct } from 'constructs';

export const ENVIRONMENT_TAG = 'prd';

export function applyStandardTags(scope: Construct, project: string): void {
  Tags.of(scope).add('project', project);
  Tags.of(scope).add('environment', ENVIRONMENT_TAG);
}
