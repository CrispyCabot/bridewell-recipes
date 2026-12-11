import { CfnOutput, Stack, Tags } from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import type { Construct } from 'constructs';
import { ApiConstruct } from './constructs/api.js';
import { DataConstruct } from './constructs/data.js';
import { MailConstruct } from './constructs/mail.js';
import { WebConstruct } from './constructs/web.js';
import { API_DOMAIN_NAME, DOMAIN_NAME, HOSTED_ZONE_ID_PARAMETER } from './domain.js';
import type { MainStackProps } from './MainStackProps.js';
import { applyStandardTags } from './tags.js';

const ANDROID_APP_ORIGIN = 'https://localhost';
const LOCAL_DEV_ORIGIN = 'http://localhost:5173';

export class MainStack extends Stack {
  constructor(scope: Construct, id: string, props: MainStackProps) {
    super(scope, id, props);
    applyStandardTags(this);

    const zone = route53.PublicHostedZone.fromPublicHostedZoneAttributes(this, 'Zone', {
      hostedZoneId: ssm.StringParameter.valueForStringParameter(this, HOSTED_ZONE_ID_PARAMETER),
      zoneName: DOMAIN_NAME,
    });

    const certificate = props.useCustomDomain
      ? new acm.Certificate(this, 'Certificate', {
          domainName: DOMAIN_NAME,
          subjectAlternativeNames: [API_DOMAIN_NAME],
          validation: acm.CertificateValidation.fromDns(zone),
        })
      : undefined;
    if (certificate !== undefined) Tags.of(certificate).add('component', 'dns');
    const domain = (name: string) => (certificate === undefined ? {} : { domainName: name, certificate });

    const customWebUrl = `https://${DOMAIN_NAME}`;
    const data = new DataConstruct(this, 'Data', { uploadOrigins: [customWebUrl, 'https://*.cloudfront.net', ANDROID_APP_ORIGIN, LOCAL_DEV_ORIGIN] });
    const web = new WebConstruct(this, 'Web', { photosBucket: data.photosBucket, ...domain(DOMAIN_NAME) });
    const webUrl = props.useCustomDomain ? customWebUrl : `https://${web.distribution.distributionDomainName}`;

    new MailConstruct(this, 'Mail', zone);

    const apiOrigin = props.useCustomDomain ? `https://${API_DOMAIN_NAME}` : undefined;
    const api = new ApiConstruct(this, 'Api', {
      table: data.table,
      photosBucket: data.photosBucket,
      webOrigin: webUrl,
      apiOrigin: apiOrigin ?? 'pending',
      mailDomain: DOMAIN_NAME,
      firebaseSecretName: props.firebaseSecretName,
      ...domain(API_DOMAIN_NAME),
    });
    const apiUrl = apiOrigin ?? api.httpApi.apiEndpoint;
    if (apiOrigin === undefined) {
      for (const fn of [api.fn, api.exportFn, api.digestFn]) fn.addEnvironment('API_ORIGIN', apiUrl);
    }

    if (api.domain !== undefined) {
      const toDistribution = route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(web.distribution));
      new route53.ARecord(this, 'AppAlias', { zone, target: toDistribution });
      new route53.AaaaRecord(this, 'AppAliasV6', { zone, target: toDistribution });
      new route53.ARecord(this, 'ApiAlias', {
        zone,
        recordName: 'api',
        target: route53.RecordTarget.fromAlias(
          new targets.ApiGatewayv2DomainProperties(api.domain.regionalDomainName, api.domain.regionalHostedZoneId),
        ),
      });
    }

    new CfnOutput(this, 'ApiUrl', { value: apiUrl });
    new CfnOutput(this, 'WebUrl', { value: webUrl });
    new CfnOutput(this, 'McpConnectorUrl', { value: `${apiUrl}/mcp` });
    new CfnOutput(this, 'TableName', { value: data.table.tableName });
    new CfnOutput(this, 'PhotosBucketName', { value: data.photosBucket.bucketName });
    new CfnOutput(this, 'WebBucketName', { value: web.webBucket.bucketName });
    new CfnOutput(this, 'DistributionId', { value: web.distribution.distributionId });
    new CfnOutput(this, 'CustomDomainEnabled', { value: String(props.useCustomDomain) });
  }
}
