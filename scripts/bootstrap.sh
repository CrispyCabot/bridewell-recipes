#!/usr/bin/env bash
# One-time setup: creates the GitHub deploy role and the recipes.bridewell.me hosted zone, then prints the next steps.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
outputs="$root/cdk-bootstrap-outputs.json"

cd "$root"
npm ci --no-audit --no-fund
cd infrastructure
npx cdk deploy BridewellRecipesBootstrap --require-approval never --outputs-file "$outputs"

node "$root/scripts/print-bootstrap-steps.mjs" "$outputs"
