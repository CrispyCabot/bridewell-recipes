# Bridewell Family Recipes

Read `CrispyCabot/agent-rules/CLAUDE.md` for the global coding rules. In short: minimal comments (3 lines max), no emojis in files, one TypeScript interface per file, docs written as standalone documentation, update this file and README.md at the end of a task. No tests unless asked (see chrisbridewell-infrastructure PRACTICES.md).

## Sites

One codebase runs a separate recipe site per family. `sites.json` lists them; each entry has `id`, `familyName`, optional `siteName`, `domain` (or `null`), `useCustomDomain`, `zoneInBootstrapStack` and `android`. Each site gets its own stack, table, buckets, Lambdas, members and sign-ins; nothing is shared but the code and the deploy role.

- Names come from `infrastructure/lib/sites.ts` (`siteNames`): resource prefix `<id>-recipes`, stack and table `<Id>Recipes`, DNS stack `<Id>RecipesDns`, display name `siteName` or else `<familyName> Family Recipes`, zone id at SSM `/<id>-recipes/dns/hosted-zone-id`. The Bridewell names (`BridewellRecipes`, `bridewell-recipes-*`) are exactly the ones the site had before it became configurable; never rename them.
- A site with no `domain` has no hosted zone, certificate or SES identity and is served from its CloudFront name. Its API sends no email (`MAIL_DOMAIN` is empty, and in Lambda nothing is printed), and its app is built with `VITE_EMAIL_ENABLED=false`, which hides email sign-in and the "email the invite" box, so members sign in with invite links only.
- A site with a `domain` gets its hosted zone in its own `<Id>RecipesDns` stack, deployed by CI before the main stack, and its SES identity records in that zone. Email (the API's `MAIL_DOMAIN` and the app's email sign-in) stays off until `useCustomDomain` is true, because SES can't verify the domain before the delegation resolves. Bridewell is the exception: `zoneInBootstrapStack: true` keeps its zone in `BridewellRecipesBootstrap`, where it was created. `useCustomDomain` stays false until the zone's NS records resolve.
- The API reads `SITE_ID`, `SITE_NAME` and `FAMILY_NAME` (set by the stack) for email text, the MCP server name and the connector client id `<id>-recipes-connector`. The app reads `VITE_FAMILY_NAME` and `VITE_SITE_NAME` (both set by the deploy matrix) at build time for the header, title, settings and default book title (`app/src/site.ts`).
- Only one site may set `"android": true` (Bridewell); the app id is fixed.
- Deploy: the `sites` job runs `scripts/site-matrix.ts`, which turns `sites.json` into a matrix; one `deploy (<id>)` job per site deploys its DNS stack if any, then its main stack with `--exclusively`, builds the app with that site's names and publishes it. The Android job reads the Android site's stack outputs itself.
- Scripts take the site from `--site <id>` (add-member) or the `SITE` environment variable (default `bridewell`). The `Add family member` and `Read Lambda logs` workflows have a `site` input.
- Chris and Maddie's site (`chrismaddie`) is at `chrismaddierecipes.chrisbridewell.dev`. Its zone is delegated from the chrisbridewell.dev zone in CrispyCabot/chrisbridewell-infrastructure (`APP_ZONE_DELEGATIONS` in `infrastructure/lib/domains/chrisbridewell-dev-zone.ts`), which lives in the same AWS account, so a subdomain of chrisbridewell.dev needs no one else's DNS.
- Adding a site: add an entry to `sites.json` and push. Reserved Lambda concurrency is 8 per site, so check the account's Lambda concurrency quota before adding many.

## Infrastructure

- CDK v2 in `infrastructure/`, us-east-1. One `<Id>Recipes` stack per site (deployed by GitHub Actions) and `BridewellRecipesBootstrap` (deployed once by hand with `npx cdk deploy BridewellRecipesBootstrap` from `infrastructure/`), which holds the GitHub deploy role used for every site and the Bridewell zone.
- The hosted zone for `recipes.bridewell.me` lives in the bootstrap stack, so its name servers were known before the first CI deploy. bridewell.me itself is owned and hosted by someone else; the only records there are the four NS records that delegate `recipes`.
- Every site has `useCustomDomain: true`: Bridewell is at `https://recipes.bridewell.me` (API `https://api.recipes.bridewell.me`) and Ramsey at `https://ramseyrecipes.bridewell.me` (API `https://api.ramseyrecipes.bridewell.me`), each delegated by four NS records in bridewell.me; Chris and Maddie's is at `https://chrismaddierecipes.chrisbridewell.dev` (API `https://api.chrismaddierecipes.chrisbridewell.dev`), delegated from the chrisbridewell.dev zone. With it on, the CloudFront viewer-request function 301-redirects any other host (the distribution's own `cloudfront.net` name) to the custom domain, so links shared before the switch keep working. The `Check DNS` workflow looks a name up through public resolvers, since the dev container cannot. The `Check email` workflow shows whether SES has production access and whether a site's domain identity is verified. SES gives up on DKIM and MAIL FROM 72 hours after the identity is created, so a site whose NS records arrive later shows FAILED; once DNS resolves, run it with `retry` to restart verification.
- Tags: `project=<id>-recipes`, `environment=prd`, plus a `component` tag per construct.
- Main stack constructs (`infrastructure/lib/constructs/`), shown with Bridewell's names: `data` (DynamoDB `BridewellRecipes`, S3 `bridewell-recipes-photos`), `web` (S3 `bridewell-recipes-web` plus one CloudFront distribution that also serves `photos/*` from the photos bucket), `api` (Lambdas `bridewell-recipes-api`, `bridewell-recipes-book-export`, `bridewell-recipes-monthly-digest`, the HTTP API and the monthly EventBridge rule), `mail` (only for a site with a zone: SES identity for its domain with DKIM, MAIL FROM and DMARC records).
- Every hardcoded limit (throttling, reserved concurrency, DynamoDB max throughput, body and upload sizes, `packages/shared/src/limits.ts`) is listed in `docs/scalability-limits.md` in CrispyCabot/chrisbridewell-app-monetization. Update it when one changes.

## Layout

- `packages/shared` (`@br/shared`): zod input schemas, response interfaces, limits, the recipe text parser and the simple formatting rules (`**bold**`, `- ` bullets, `1. ` numbers, a line ending in `:` is a heading inside a list).
- `api` (`@br/api`): Hono on Lambda (`src/lambda.ts`), run locally by `src/dev-server.ts`. Single-table DynamoDB access in `src/db/`, one file per item kind; keys in `src/db/keys.ts`.
- `app` (`@br/app`): React 19 + Vite + react-router + TanStack Query, wrapped by Capacitor for Android (`dev.chrisbridewell.bridewellrecipes`). Confirmations use the in-app modal from `app/src/dialog/` (`useConfirm` for yes or cancel, `useAsk` for several choices), never `window.confirm`, `alert` or `prompt`.
- `scripts`: `add-member.ts` and `sample-recipes.ts` run against a live stack with local AWS credentials; `write-dev-env.mjs` writes the local env files; `site-matrix.ts` feeds the deploy matrix.

## Recipes

- Each recipe has an optional type from `RECIPE_TYPES` in `packages/shared/src/recipeInput.ts`; older recipes stored before it read back as `''`. The recipe list shows a Type filter once two types are in use.
- Tools and equipment (`equipment`) come before ingredients on the form, the recipe page and in books.
- Prep time is hands-on time; cook time is the mostly unattended oven, stove or slow cooker time. Both are free text.
- A recipe can have an owner (`ownerId`, a member id) besides the person who added it. The owner can edit and delete it and gets its comment emails. Only the person who added it or an admin can change the owner; `PUT` drops `ownerId` from anyone else. Choosing "Someone new" on the form adds them as a regular member first (`POST /members`) and shows their invite link after saving, so the edit right is already theirs when they join. Recipes stored before owners have none.

## Sign-in

- No Cognito. Any member can add someone from the Family page (`POST /members`), which always creates a regular member; only admins (`/admin/members`) can make admins, edit or remove people, or make new links. Each new person gets a one-use invite link (120 days). Opening it signs them in for a year, sliding. On a new device they get a 6-digit code by email (15 minutes, 5 tries, 5 codes an hour).
- Any member can also make a share link on the Family page (`POST /members/join-link`, 1, 7 or 30 days). It is reusable until it expires (`JOINLINK#<sha256>` item with a TTL). `/join/:token` shows who made it; posting a name and email there creates a regular member and signs them in. An email already in the family gets a 409 and has to sign in normally, so a share link never signs in an existing member. There is no way to turn a link off early; admins remove anyone who should not have joined.
- Sessions are opaque `<memberId>.<secret>` bearer tokens stored hashed under the member. The web app keeps it in localStorage (`br.session`).
- The last admin can never be removed or demoted.

## MCP server

- `/mcp` on the API, stateless Streamable HTTP. It runs its own OAuth: `/oauth/authorize` sends the person to the web app's `/connect` page, which approves through `POST /oauth/approve`; `/oauth/token` checks PKCE and returns a one-year connector session (no refresh tokens). Allowed redirect URIs come from `@chrisbridewell/agent-connect`.
- Tools: `search_recipes`, `get_recipe`, `add_recipe`, `update_recipe`, `add_comment`, `edit_comment`.

## Photos and books

- The app resizes each photo to a full JPEG (2000px) and a thumbnail (600px, `-thumb.jpg`) and uploads both with presigned POSTs (JPEG only, 8 MB). Photo URLs are public but unguessable (random UUIDs behind CloudFront), a deliberate trade-off so the app and the PDF need no signed URLs.
- Book PDFs are built by pdfmake in the `book-export` Lambda (run inline by the dev server) and stored under `exports/` in the photos bucket for 30 days; the app downloads them through a one-hour presigned URL.
- Book looks (font, page border, color) live in `packages/shared/src/bookTheme.ts`. Color is any `#rrggbb` hex; `BOOK_COLOR_PRESETS` are the swatches and `bookTheme()` maps the old named colors (brick, sage, navy, charcoal) and fills defaults for books saved before themes existed. Borders are drawn in `api/src/book/border.ts`: rects and lines through pdfmake `canvas`, the swirl corners and cursive flourish as inline SVG. Everything stays at least 0.5 in from the page edge, the safety margin print services such as Lulu ask for. Fonts come from `@fontsource` packages (WOFF files, read from disk by `api/src/book/render.ts` and installed into both Lambdas through `nodeModules`); Roboto comes from pdfmake's own `vfs_fonts`.
- The book preview is the real PDF: `POST /books/preview` renders the unsaved settings with the first `BOOK_PREVIEW_RECIPES` chosen recipes (or `SAMPLE_RECIPE`) using photo thumbnails, and the app draws its pages with pdfjs-dist (`app/src/books/BookPreview.tsx`, lazy-loaded, debounced). There is no separate preview layout to keep in step.
- The book page links to Lulu's cookbook printing for a bound copy; the PDF is US Letter without bleed, which Lulu accepts and pads with white.
- pdfmake stays on 0.2.x: 0.3 pulls in ESM-only fontkit and linebreak through `require()`, which the Lambda Node runtime refuses at startup (`ERR_REQUIRE_ESM`). Test export changes with `node --no-experimental-require-module` against the synthesized asset. The app gives up waiting after six minutes, past the Lambda's five-minute timeout.

- The "Read Lambda logs" workflow prints the recent logs of one Lambda, AES-encrypted with a random key that is itself RSA-encrypted with the `public_key` input, because run logs in this public repo are readable by anyone. Decrypt the key with `openssl pkeyutl -decrypt -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256`, then the logs with `openssl enc -d -aes-256-cbc -pbkdf2 -pass pass:<key>`.

## Email and notifications

- SES from `family@<domain>` for a site with a domain. With `MAIL_DOMAIN` empty, local dev prints emails to the console and a deployed site without a domain sends nothing.
- Only a comment's author can edit its text (`PATCH /recipes/:id/comments/:commentId`); admins can remove any comment but not edit it. An edit sets `editedAt`, shows "edited" and sends no email. Comments stored before edits have no `editedAt`.
- Comments and "I made this" notify the recipe's owner, replies notify the parent author, and anyone with "everything" on. Every email has a one-tap turn-off link (`/unsubscribe`). The monthly digest runs on the 1st.
- Android push (FCM v1) is optional: set `firebaseSecretName` in `infrastructure/bin/app.ts` to a Secrets Manager secret holding the Firebase service account JSON and build the app with `VITE_PUSH_ENABLED=true`.

## Android

- Capacitor app id `dev.chrisbridewell.bridewellrecipes`; `app/android` is committed. Icons and splash come from `app/assets` via `npx @capacitor/assets generate --android`; the Play icon is `brand/play-icon-512.png`.
- Deploy builds the APK and AAB on every push to main. Play upload also needs the `PLAY_RELEASE_ENABLED` repo variable, so missing Play setup never fails a deploy.
