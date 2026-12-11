import { RemovalPolicy, Tags } from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import type { WebConstructProps } from './WebConstructProps.js';

export class WebConstruct extends Construct {
  readonly webBucket: s3.Bucket;
  readonly distribution: cloudfront.Distribution;

  constructor(scope: Construct, id: string, props: WebConstructProps) {
    super(scope, id);
    Tags.of(this).add('component', 'web');

    this.webBucket = new s3.Bucket(this, 'WebBucket', {
      bucketName: `${props.names.prefix}-web`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const customDomain =
      props.domainName !== undefined && props.certificate !== undefined
        ? {
            domainNames: [props.domainName],
            certificate: props.certificate,
            minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
          }
        : {};

    // Only the SPA's own routes fall back to index.html; a missing photo stays a 404 from its own behavior.
    // With a custom domain, the old cloudfront.net address redirects there so saved links keep working.
    const spaFallback = new cloudfront.Function(this, 'SpaFallback', {
      functionName: `${props.names.prefix}-spa-fallback`,
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromInline(`function handler(event) {
  var r = event.request;
  var domain = ${JSON.stringify(props.domainName ?? '')};
  var host = r.headers.host ? r.headers.host.value : '';
  if (domain !== '' && host !== domain) {
    var qs = Object.keys(r.querystring).map(function (k) { var v = r.querystring[k].value; return v === '' ? k : k + '=' + v; }).join('&');
    return { statusCode: 301, statusDescription: 'Moved Permanently', headers: { location: { value: 'https://' + domain + r.uri + (qs ? '?' + qs : '') } } };
  }
  if (r.uri.indexOf('.') === -1) r.uri = '/index.html';
  return r;
}`),
    });

    this.distribution = new cloudfront.Distribution(this, 'Distribution', {
      ...customDomain,
      comment: `${props.names.prefix} web app and photos`,
      defaultRootObject: 'index.html',
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(this.webBucket as s3.IBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        functionAssociations: [{ function: spaFallback, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST }],
      },
      additionalBehaviors: {
        'photos/*': {
          origin: origins.S3BucketOrigin.withOriginAccessControl(props.photosBucket as s3.IBucket),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        },
      },
    });
  }
}
