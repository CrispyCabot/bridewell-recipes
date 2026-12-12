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
import type { MainStackProps } from './MainStackProps.js';
import { siteNames } from './sites.js';
import { applyStandardTags } from './tags.js';

const ANDROID_APP_ORIGIN = 'https://localhost';
const LOCAL_DEV_ORIGIN = 'http://localhost:5173';

export class MainStack extends Stack {
  constructor(scope: Construct, id: string, props: MainStackProps) {
    super(scope, id, props);
    const { site } = props;
    const names = siteNames(site);
    applyStandardTags(this, names.prefix);

    const zone = site.domain === null
      ? undefined
      : route53.PublicHostedZone.fromPublicHostedZoneAttributes(this, 'Zone', {
          hostedZoneId: ssm.StringParameter.valueForStringParameter(this, names.zoneIdParameter),
          zoneName: site.domain,
        });
    const customDomain = site.useCustomDomain && site.domain !== null && zone !== undefined ? site.domain : undefined;
    const apiDomain = customDomain === undefined ? undefined : `api.${customDomain}`;

    const certificate = customDomain === undefined || apiDomain === undefined || zone === undefined
      ? undefined
      : new acm.Certificate(this, 'Certificate', {
          domainName: customDomain,
          subjectAlternativeNames: [apiDomain],
          validation: acm.CertificateValidation.fromDns(zone),
        });
    if (certificate !== undefined) Tags.of(certificate).add('component', 'dns');
    const domain = (name: string | undefined) => (certificate === undefined || name === undefined ? {} : { domainName: name, certificate });

    const uploadOrigins = [...(site.domain === null ? [] : [`https://${site.domain}`]), 'https://*.cloudfront.net', ANDROID_APP_ORIGIN, LOCAL_DEV_ORIGIN];
    const data = new DataConstruct(this, 'Data', { names, uploadOrigins });
    const web = new WebConstruct(this, 'Web', { names, photosBucket: data.photosBucket, ...domain(customDomain) });
    const webUrl = customDomain === undefined ? `https://${web.distribution.distributionDomainName}` : `https://${customDomain}`;

    if (zone !== undefined) new MailConstruct(this, 'Mail', zone);

    const apiOrigin = apiDomain === undefined ? undefined : `https://${apiDomain}`;
    const api = new ApiConstruct(this, 'Api', {
      names,
      familyName: site.familyName,
      table: data.table,
      photosBucket: data.photosBucket,
      webOrigin: webUrl,
      apiOrigin: apiOrigin ?? 'pending',
      mailDomain: customDomain ?? '',
      firebaseSecretName: props.firebaseSecretName,
      ...domain(apiDomain),
    });
    const apiUrl = apiOrigin ?? api.httpApi.apiEndpoint;
    if (apiOrigin === undefined) {
      for (const fn of [api.fn, api.exportFn, api.digestFn]) fn.addEnvironment('API_ORIGIN', apiUrl);
    }

    if (api.domain !== undefined && zone !== undefined) {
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
    new CfnOutput(this, 'CustomDomainEnabled', { value: String(customDomain !== undefined) });
  }
}
