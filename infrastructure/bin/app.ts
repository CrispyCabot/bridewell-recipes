#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { BootstrapStack } from '../lib/bootstrap-stack.js';
import { MainStack } from '../lib/main-stack.js';

const app = new App();
const env = {
  ...(process.env.CDK_DEFAULT_ACCOUNT ? { account: process.env.CDK_DEFAULT_ACCOUNT } : {}),
  region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
};

new MainStack(app, 'BridewellRecipes', {
  stackName: 'BridewellRecipes',
  env,
  useCustomDomain: false,
});

new BootstrapStack(app, 'BridewellRecipesBootstrap', {
  stackName: 'BridewellRecipesBootstrap',
  env,
  githubOwner: 'CrispyCabot',
  githubRepo: 'bridewell-recipes',
  githubOwnerId: '18431358',
  githubRepoId: '1491971533',
});
