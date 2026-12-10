import { CfnOutput, Fn, RemovalPolicy, Stack, Tags } from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import type { Construct } from 'constructs';
import type { BootstrapStackProps } from './BootstrapStackProps.js';
import { DOMAIN_NAME, HOSTED_ZONE_ID_PARAMETER } from './domain.js';
import { applyStandardTags } from './tags.js';

// Deployed once by hand. The hosted zone lives here so its name servers exist before the first CI deploy.
export class BootstrapStack extends Stack {
  constructor(scope: Construct, id: string, props: BootstrapStackProps) {
    super(scope, id, props);
    applyStandardTags(this);

    const providerArn = `arn:aws:iam::${this.account}:oidc-provider/token.actions.githubusercontent.com`;
    const { githubOwner, githubOwnerId, githubRepo, githubRepoId } = props;

    const role = new iam.Role(this, 'DeployRole', {
      roleName: 'BridewellRecipesGithubDeploy',
      assumedBy: new iam.WebIdentityPrincipal(providerArn, {
        StringEquals: { 'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com' },
        StringLike: {
          'token.actions.githubusercontent.com:sub': [
            `repo:${githubOwner}/${githubRepo}:*`,
            `repo:${githubOwner}@${githubOwnerId}/${githubRepo}@${githubRepoId}:*`,
          ],
        },
      }),
      managedPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName('AdministratorAccess')],
    });
    Tags.of(role).add('component', 'ci-cd');

    const zone = new route53.PublicHostedZone(this, 'Zone', {
      zoneName: DOMAIN_NAME,
      comment: 'Bridewell Family Recipes, delegated from bridewell.me',
    });
    zone.applyRemovalPolicy(RemovalPolicy.RETAIN);
    Tags.of(zone).add('component', 'dns');

    new ssm.StringParameter(this, 'ZoneIdParameter', {
      parameterName: HOSTED_ZONE_ID_PARAMETER,
      stringValue: zone.hostedZoneId,
      description: `Route 53 hosted zone for ${DOMAIN_NAME}`,
    });

    new CfnOutput(this, 'DeployRoleArn', { value: role.roleArn });
    new CfnOutput(this, 'HostedZoneId', { value: zone.hostedZoneId });
    new CfnOutput(this, 'ZoneNameServers', {
      description: 'NS records for host "recipes" in the bridewell.me DNS',
      value: Fn.join(',', zone.hostedZoneNameServers ?? []),
    });
  }
}
