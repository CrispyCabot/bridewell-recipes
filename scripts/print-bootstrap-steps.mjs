import { readFileSync } from 'node:fs';

const outputs = JSON.parse(readFileSync(process.argv[2], 'utf8')).BridewellRecipesBootstrap;
const nameServers = outputs.ZoneNameServers.split(',').map((ns) => ns.trim()).filter(Boolean);

const records = nameServers.map((ns) => `  Type: NS   Host: recipes   Value: ${ns}   TTL: 1 hour (or the default)`).join('\n');

console.log(`
Bootstrap done.

1. Set this repo's GitHub secrets (from chrisbridewell-infrastructure, in Git Bash):

  scripts/setup-app-repo.sh CrispyCabot/bridewell-recipes --all-shared --aws-deploy-role-arn ${outputs.DeployRoleArn}

2. Send Cory these ${nameServers.length} DNS records for bridewell.me. They hand recipes.bridewell.me (and anything under it)
   to this app's DNS, so nothing else on bridewell.me changes and later changes never need him:

${records}

   If his DNS host asks for a full name instead of a host, use recipes.bridewell.me.
   If it wants values without a trailing dot, leave the dot off.
`);
