import { CfnOutput, Stack, Tags } from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import type { Construct } from 'constructs';
import type { BootstrapStackProps } from './BootstrapStackProps.js';
import { applyStandardTags } from './tags.js';
import { addSiteZone } from './zone.js';

// Deployed once by hand. Its deploy role deploys every site; the first site's hosted zone lives here too.
export class BootstrapStack extends Stack {
  constructor(scope: Construct, id: string, props: BootstrapStackProps) {
    super(scope, id, props);
    applyStandardTags(this, 'bridewell-recipes');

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

    if (props.zoneSite !== undefined) addSiteZone(this, props.zoneSite);

    new CfnOutput(this, 'DeployRoleArn', { value: role.roleArn });
  }
}
