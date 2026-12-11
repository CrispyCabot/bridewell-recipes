# Bridewell Family Recipes

Read `CrispyCabot/agent-rules/CLAUDE.md` for the global coding rules. In short: minimal comments (3 lines max), no emojis in files, one TypeScript interface per file, docs written as standalone documentation, update this file and README.md at the end of a task. No tests unless asked (see chrisbridewell-infrastructure PRACTICES.md).

## Infrastructure

- CDK v2 in `infrastructure/`. Stacks `BridewellRecipes` (deployed by GitHub Actions) and `BridewellRecipesBootstrap` (deployed once by hand with `npx cdk deploy BridewellRecipesBootstrap` from `infrastructure/`), both in us-east-1.
- The hosted zone for `recipes.bridewell.me` lives in the bootstrap stack, so its name servers are known before the first CI deploy. Its id is published at SSM `/bridewell-recipes/dns/hosted-zone-id` and the main stack imports it. bridewell.me itself is owned and hosted by someone else; the only records there are the four NS records that delegate `recipes`.
- `useCustomDomain` in `infrastructure/bin/app.ts` stays false until that delegation resolves, because the ACM certificate cannot validate before it does.
- Tags: `project=bridewell-recipes`, `environment=prd`, plus a `component` tag per construct.
