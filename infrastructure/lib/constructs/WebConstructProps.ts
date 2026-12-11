import type * as acm from 'aws-cdk-lib/aws-certificatemanager';
import type * as s3 from 'aws-cdk-lib/aws-s3';

export interface WebConstructProps {
  readonly photosBucket: s3.Bucket;
  readonly domainName?: string;
  readonly certificate?: acm.ICertificate;
}
