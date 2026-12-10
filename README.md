# Bridewell Family Recipes

A private recipe site for the Bridewell family, at https://recipes.bridewell.me.

## One-time setup

In Git Bash, with AWS credentials for the personal account:

```bash
npm run bootstrap
```

It creates the GitHub deploy role and the `recipes.bridewell.me` hosted zone (stack `BridewellRecipesBootstrap`), then prints the `setup-app-repo.sh` command for this repo's GitHub secrets and the NS records to add for host `recipes` in the bridewell.me DNS.
