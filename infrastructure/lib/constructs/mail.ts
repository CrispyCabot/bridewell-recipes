import { Tags } from 'aws-cdk-lib';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as ses from 'aws-cdk-lib/aws-ses';
import { Construct } from 'constructs';

// DKIM, MAIL FROM and DMARC records go in the site's zone, so the identity verifies once the parent domain delegates it.
export class MailConstruct extends Construct {
  constructor(scope: Construct, id: string, zone: route53.IPublicHostedZone) {
    super(scope, id);
    Tags.of(this).add('component', 'email');

    new ses.EmailIdentity(this, 'Identity', {
      identity: ses.Identity.publicHostedZone(zone),
      mailFromDomain: `mail.${zone.zoneName}`,
    });
    new route53.TxtRecord(this, 'Dmarc', { zone, recordName: '_dmarc', values: ['v=DMARC1; p=none'] });
  }
}
