# Family Recipes

Private recipe sites for families, one per entry in `sites.json`:

| Site | Address |
| --- | --- |
| Bridewell | https://recipes.bridewell.me |
| Ramsey | https://ramseyrecipes.bridewell.me |
| Chris and Maddie | https://chrismaddierecipes.chrisbridewell.dev |

Each site has its own data, photos, members and sign-ins. Every push to main deploys every site.

## Adding a site

Add an entry to `sites.json` (`siteName` is optional and replaces the default `<familyName> Family Recipes`) with `"domain": null` and `"useCustomDomain": false`, then push. The site comes up at its CloudFront address, with invite links only (no email). To give it a domain later, set `domain`, push, add NS records for that name pointing at the `ZoneNameServers` output of its `<Id>RecipesDns` stack, and once they resolve set `useCustomDomain: true`.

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

`useCustomDomain` in `sites.json` turns on a site's domain once those records resolve (the `Check DNS` workflow shows them).

## Adding the first admin

```bash
npm run add-member -- --site ramsey --email you@example.com --name "Your Name" --admin
```

`--site` defaults to `bridewell`. It prints a one-use sign-in link. `--name` is the name the family sees; each person can change their own in Settings. `--email-invite` also emails the link. Running it again for someone already added gives them a fresh link.

Everyone else can be added from the Family page in the app, or from GitHub: Actions > "Add family member" > Run workflow, with the site's id. The workflow never prints the email, name or link, because the repo is public; get the link from the Family page, tick "Email them the sign-in link", or give an RSA public key so the link is printed encrypted for you.

The Family page can also make a share link that lasts 1 day, 1 week or 30 days. Anyone who opens it types their name and email and joins as a regular member.

## Email

Amazon SES starts in sandbox mode, where it only sends to verified addresses. Request production access for us-east-1 in the SES console so invites, sign-in codes and notifications reach the family.

## Local development

```bash
npm install
npm run dev:env   # reads the deployed stack outputs
npm run dev       # API on :8787, app on :5173
```

`SITE=ramsey npm run dev:env` points local dev at another site. Local dev uses the live table and photos bucket. Emails, including sign-in codes, print in the API terminal instead of sending.

## Sample recipes

```bash
npm run sample-recipes -- add      # three made-up recipes marked as samples
npm run sample-recipes -- remove
```

## Android

```bash
npm run dev:env          # writes app/.env.android.local from the stack outputs
npm run android:apk      # debug APK, or android:run to install over USB
```

Every deploy also builds a debug APK (attached to the Deploy run as `bridewell-recipes-android`) and a Play bundle. The bundle is only released to Google Play once the app exists in Play Console and the repo variable `PLAY_RELEASE_ENABLED` is `true`; without the Play secrets it is signed with a throwaway key and kept as a build check.

Push notifications are off until Firebase is set up: add `app/android/app/google-services.json`, store the Firebase service account JSON in Secrets Manager, set `firebaseSecretName` in `infrastructure/bin/app.ts`, and build with `VITE_PUSH_ENABLED=true`.
