import type * as acm from 'aws-cdk-lib/aws-certificatemanager';
import type * as s3 from 'aws-cdk-lib/aws-s3';

import type { SiteNames } from '../SiteNames.js';

export interface WebConstructProps {
  readonly names: SiteNames;
  readonly photosBucket: s3.Bucket;
  readonly domainName?: string;
  readonly certificate?: acm.ICertificate;
}
