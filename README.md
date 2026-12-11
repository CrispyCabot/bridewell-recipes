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

Once the NS records resolve (`dig NS recipes.bridewell.me`), set `useCustomDomain: true` in `infrastructure/bin/app.ts` and push to main.

Every push to main deploys. Until the custom domain is on, the site is at the `WebUrl` output of the `BridewellRecipes` stack.

## Adding the first admin

```bash
npm run add-member -- --admin --name "Your Name" --email you@example.com
```

It prints a one-use sign-in link. After that, add everyone else from the Family page in the app.

## Email

Amazon SES starts in sandbox mode, where it only sends to verified addresses. Request production access for us-east-1 in the SES console so invites, sign-in codes and notifications reach the family.

## Local development

```bash
npm install
npm run dev:env   # reads the deployed stack outputs
npm run dev       # API on :8787, app on :5173
```

Local dev uses the live table and photos bucket. Emails, including sign-in codes, print in the API terminal instead of sending.

## Sample recipes

```bash
npm run sample-recipes -- add      # three made-up recipes marked as samples
npm run sample-recipes -- remove
```
