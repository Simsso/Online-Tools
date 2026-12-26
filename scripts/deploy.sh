#!/usr/bin/env bash
# Builds the site, runs the tests and uploads dist/ to the static hosting bucket behind
# the timodenk-com load balancer (host tools.timodenk.com).
#
# Clean URLs: every page is uploaded twice, as <slug>/index.html and as the extension-less
# object <slug> (Content-Type text/html), so /<slug> is served directly instead of being
# redirected to /<slug>/index.html by the bucket's website configuration.
set -euo pipefail
cd "$(dirname "$0")/.."

BUCKET="${BUCKET:-gs://tools-timodenk-com}"

npm test
npm run e2e
node scripts/build.mjs

# 1. everything in dist/ (the extension-less page copies are handled below, so rsync leaves them alone)
gcloud storage rsync dist "$BUCKET" --recursive --delete-unmatched-destination-objects \
  --exclude='^([\w-]+|index\.php)$' \
  --cache-control='public, max-age=300'

# 2. extension-less copies of every page (/<slug>, /index.php). They are staged under their final
#    names and copied to the bucket root: "cp file gs://bucket/<slug>" would land in <slug>/ instead,
#    because that folder already exists.
staging="$(mktemp -d)"
trap 'rm -rf "$staging"' EXIT
pages=()
for page in dist/*/index.html; do
  slug="$(basename "$(dirname "$page")")"
  [[ "$slug" =~ ^(assets|tools|vendor)$ ]] && continue
  pages+=("$slug")
  cp "$page" "$staging/$slug"
done
gcloud storage cp "$staging"/* "$BUCKET/" --content-type='text/html; charset=utf-8' --cache-control='public, max-age=300' --quiet

# 3. delete extension-less copies of pages that no longer exist
for object in $(gcloud storage ls "$BUCKET/" | sed -n "s#^$BUCKET/\([A-Za-z0-9_-]*\)\$#\1#p"); do
  if [[ " ${pages[*]} " != *" $object "* ]]; then
    echo "removing stale page $object"
    gcloud storage rm "$BUCKET/$object" --quiet
  fi
done

echo "deployed to $BUCKET"
