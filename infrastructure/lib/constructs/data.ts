import { Duration, RemovalPolicy, Tags } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import type { DataConstructProps } from './DataConstructProps.js';

export const TABLE_MAX_READ_REQUEST_UNITS = 200;
export const TABLE_MAX_WRITE_REQUEST_UNITS = 100;
export const BOOK_EXPORT_RETENTION_DAYS = 30;

export class DataConstruct extends Construct {
  readonly table: dynamodb.TableV2;
  readonly photosBucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: DataConstructProps) {
    super(scope, id);
    Tags.of(this).add('component', 'data');

    this.table = new dynamodb.TableV2(this, 'Table', {
      tableName: props.names.table,
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand({
        maxReadRequestUnits: TABLE_MAX_READ_REQUEST_UNITS,
        maxWriteRequestUnits: TABLE_MAX_WRITE_REQUEST_UNITS,
      }),
      timeToLiveAttribute: 'ttl',
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: RemovalPolicy.RETAIN,
    });

    this.photosBucket = new s3.Bucket(this, 'PhotosBucket', {
      bucketName: `${props.names.prefix}-photos`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      removalPolicy: RemovalPolicy.RETAIN,
      cors: [{ allowedMethods: [s3.HttpMethods.POST], allowedOrigins: props.uploadOrigins, allowedHeaders: ['*'], maxAge: 3600 }],
      lifecycleRules: [
        { prefix: 'exports/', expiration: Duration.days(BOOK_EXPORT_RETENTION_DAYS) },
        { noncurrentVersionExpiration: Duration.days(30) },
      ],
    });
  }
}
