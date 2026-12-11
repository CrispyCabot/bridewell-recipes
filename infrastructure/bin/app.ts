#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { BootstrapStack } from '../lib/bootstrap-stack.js';
import { DnsStack } from '../lib/dns-stack.js';
import { MainStack } from '../lib/main-stack.js';
import type { SiteConfig } from '../lib/SiteConfig.js';
import { siteNames, SITES } from '../lib/sites.js';

const app = new App();
const env = {
  ...(process.env.CDK_DEFAULT_ACCOUNT ? { account: process.env.CDK_DEFAULT_ACCOUNT } : {}),
  region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
};

const withDomain = (site: SiteConfig): site is SiteConfig & { domain: string } => site.domain !== null;

for (const site of SITES) {
  const names = siteNames(site);
  if (withDomain(site) && !site.zoneInBootstrapStack) {
    new DnsStack(app, names.dnsStack, { stackName: names.dnsStack, env, site });
  }
  new MainStack(app, names.stack, { stackName: names.stack, env, site });
}

new BootstrapStack(app, 'BridewellRecipesBootstrap', {
  stackName: 'BridewellRecipesBootstrap',
  env,
  githubOwner: 'CrispyCabot',
  githubRepo: 'bridewell-recipes',
  githubOwnerId: '18431358',
  githubRepoId: '1491971533',
  zoneSite: SITES.filter(withDomain).find((s) => s.zoneInBootstrapStack),
});
