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
npm run add-member -- --email you@example.com --admin
```

It prints a one-use sign-in link. `--name "Their Name"` sets the name the family sees (it defaults to the start of the email, and can be changed later in the app), and `--email-invite` also emails the link. Running it again for someone already added gives them a fresh link.

Everyone else can be added from the Family page in the app, or from GitHub: Actions > "Add family member" > Run workflow. The workflow never prints the email, name or link, because the repo is public; get the link from the Family page, or tick "Email them the sign-in link".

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

## Android

```bash
npm run dev:env          # writes app/.env.android.local from the stack outputs
npm run android:apk      # debug APK, or android:run to install over USB
```

Every deploy also builds a debug APK (attached to the Deploy run as `bridewell-recipes-android`) and a Play bundle. The bundle is only released to Google Play once the app exists in Play Console and the repo variable `PLAY_RELEASE_ENABLED` is `true`; without the Play secrets it is signed with a throwaway key and kept as a build check.

Push notifications are off until Firebase is set up: add `app/android/app/google-services.json`, store the Firebase service account JSON in Secrets Manager, set `firebaseSecretName` in `infrastructure/bin/app.ts`, and build with `VITE_PUSH_ENABLED=true`.
