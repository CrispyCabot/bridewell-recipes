import type * as acm from 'aws-cdk-lib/aws-certificatemanager';
import type * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import type * as s3 from 'aws-cdk-lib/aws-s3';

export interface ApiConstructProps {
  readonly table: dynamodb.TableV2;
  readonly photosBucket: s3.Bucket;
  readonly webOrigin: string;
  readonly apiOrigin: string;
  readonly mailDomain: string;
  readonly firebaseSecretName?: string | undefined;
  readonly domainName?: string;
  readonly certificate?: acm.ICertificate;
}
