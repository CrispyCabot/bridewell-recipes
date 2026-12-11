import { RemovalPolicy } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import type { NodejsFunctionProps } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import type { Construct } from 'constructs';
import { fileURLToPath } from 'node:url';

export function functionDefaults(scope: Construct, id: string, entry: string, functionName: string): NodejsFunctionProps {
  return {
    functionName,
    entry: fileURLToPath(new URL(`../../../api/src/${entry}`, import.meta.url)),
    depsLockFilePath: fileURLToPath(new URL('../../../package-lock.json', import.meta.url)),
    handler: 'handler',
    runtime: lambda.Runtime.NODEJS_24_X,
    architecture: lambda.Architecture.ARM_64,
    logGroup: new logs.LogGroup(scope, `${id}LogGroup`, {
      logGroupName: `/aws/lambda/${functionName}`,
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    }),
    bundling: { minify: true, sourceMap: true, externalModules: [] },
  };
}
