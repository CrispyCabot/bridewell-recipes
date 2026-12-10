import { Stack } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import type { MainStackProps } from './MainStackProps.js';
import { applyStandardTags } from './tags.js';

export class MainStack extends Stack {
  constructor(scope: Construct, id: string, props: MainStackProps) {
    super(scope, id, props);
    applyStandardTags(this);
  }
}
