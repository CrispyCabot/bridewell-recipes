import { Duration, Stack, Tags } from 'aws-cdk-lib';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as events from 'aws-cdk-lib/aws-events';
import * as eventTargets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';
import type { ApiConstructProps } from './ApiConstructProps.js';
import { functionDefaults } from './functions.js';

export const API_RATE_LIMIT = 20;
export const API_BURST_LIMIT = 40;
export const API_RESERVED_CONCURRENCY = 5;
export const BOOK_EXPORT_RESERVED_CONCURRENCY = 2;

export class ApiConstruct extends Construct {
  readonly httpApi: apigwv2.HttpApi;
  readonly fn: NodejsFunction;
  readonly exportFn: NodejsFunction;
  readonly digestFn: NodejsFunction;
  readonly domain: apigwv2.DomainName | undefined;

  constructor(scope: Construct, id: string, props: ApiConstructProps) {
    super(scope, id);
    Tags.of(this).add('component', 'api');
    const stack = Stack.of(this);
    const { table, photosBucket, names } = props;
    const apiFunctionName = `${names.prefix}-api`;
    const exportFunctionName = `${names.prefix}-book-export`;
    const digestFunctionName = `${names.prefix}-monthly-digest`;

    const environment: Record<string, string> = {
      TABLE_NAME: table.tableName,
      PHOTOS_BUCKET: photosBucket.bucketName,
      WEB_ORIGIN: props.webOrigin,
      API_ORIGIN: props.apiOrigin,
      PHOTOS_BASE_URL: props.webOrigin,
      MAIL_DOMAIN: props.mailDomain,
      SITE_ID: names.prefix,
      SITE_NAME: names.siteName,
      FAMILY_NAME: props.familyName,
      NODE_OPTIONS: '--enable-source-maps',
    };
    const sendMail = new iam.PolicyStatement({
      actions: ['ses:SendEmail'],
      resources: [`arn:${stack.partition}:ses:${stack.region}:${stack.account}:identity/*`],
    });

    const pdfModules = ['pdfmake', '@fontsource/lora', '@fontsource/playfair-display', '@fontsource/caveat'];
    this.exportFn = new NodejsFunction(this, 'BookExportFn', {
      ...functionDefaults(this, 'BookExportFn', 'book/lambda.ts', exportFunctionName),
      memorySize: 2048,
      timeout: Duration.minutes(5),
      reservedConcurrentExecutions: BOOK_EXPORT_RESERVED_CONCURRENCY,
      environment,
      bundling: { minify: true, sourceMap: true, externalModules: [], nodeModules: pdfModules },
    });
    table.grantReadWriteData(this.exportFn);
    photosBucket.grantRead(this.exportFn, 'photos/*');
    photosBucket.grantPut(this.exportFn, 'exports/*');

    this.fn = new NodejsFunction(this, 'Fn', {
      ...functionDefaults(this, 'Fn', 'lambda.ts', apiFunctionName),
      memorySize: 1024,
      timeout: Duration.seconds(29),
      reservedConcurrentExecutions: API_RESERVED_CONCURRENCY,
      environment: { ...environment, BOOK_EXPORT_FUNCTION: exportFunctionName },
      bundling: { minify: true, sourceMap: true, externalModules: [], nodeModules: pdfModules },
    });
    table.grantReadWriteData(this.fn);
    photosBucket.grantReadWrite(this.fn);
    photosBucket.grantDelete(this.fn);
    this.exportFn.grantInvoke(this.fn);
    this.fn.addToRolePolicy(sendMail);

    if (props.firebaseSecretName !== undefined) {
      const secret = secretsmanager.Secret.fromSecretNameV2(this, 'FirebaseSecret', props.firebaseSecretName);
      secret.grantRead(this.fn);
      this.fn.addEnvironment('FIREBASE_SERVICE_ACCOUNT_SECRET_ARN', secret.secretArn);
    }

    this.digestFn = new NodejsFunction(this, 'DigestFn', {
      ...functionDefaults(this, 'DigestFn', 'digest/lambda.ts', digestFunctionName),
      memorySize: 256,
      timeout: Duration.minutes(2),
      reservedConcurrentExecutions: 1,
      environment,
    });
    table.grantReadData(this.digestFn);
    this.digestFn.addToRolePolicy(sendMail);
    new events.Rule(this, 'MonthlyDigestSchedule', {
      ruleName: `${names.prefix}-monthly-digest`,
      description: 'Emails the monthly digest on the 1st at 10 AM Eastern',
      schedule: events.Schedule.cron({ day: '1', hour: '15', minute: '0' }),
      targets: [new eventTargets.LambdaFunction(this.digestFn)],
    });

    if (props.domainName !== undefined && props.certificate !== undefined) {
      this.domain = new apigwv2.DomainName(this, 'DomainName', { domainName: props.domainName, certificate: props.certificate });
    }

    this.httpApi = new apigwv2.HttpApi(this, 'HttpApi', {
      apiName: `${names.prefix}-api`,
      ...(this.domain === undefined ? {} : { defaultDomainMapping: { domainName: this.domain } }),
      defaultIntegration: new HttpLambdaIntegration('DefaultIntegration', this.fn),
    });
    const stage = this.httpApi.defaultStage?.node.defaultChild as apigwv2.CfnStage;
    stage.defaultRouteSettings = { throttlingRateLimit: API_RATE_LIMIT, throttlingBurstLimit: API_BURST_LIMIT };
  }
}
