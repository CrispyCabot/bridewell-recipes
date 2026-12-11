# Bridewell Family Recipes

A private recipe site for the Bridewell family, at https://recipes.bridewell.me.

## One-time setup

With AWS credentials for the personal account:

```bash
npm install
cd infrastructure
npx cdk deploy BridewellRecipesBootstrap
```

This creates the GitHub deploy role and the `recipes.bridewell.me` hosted zone. Then:

1. From chrisbridewell-infrastructure, run `scripts/setup-app-repo.sh CrispyCabot/bridewell-recipes --all-shared --aws-deploy-role-arn <DeployRoleArn output>`.
2. Add one NS record for host `recipes` in the bridewell.me DNS for each name server in the `ZoneNameServers` output. If the DNS host wants a full name, use `recipes.bridewell.me`.
