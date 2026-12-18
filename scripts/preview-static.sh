#!/usr/bin/env bash
# Build and preview the site without `astro dev` or `astro preview`.
#
# Why this exists: when this repo lives on a Windows drive mounted into WSL
# (e.g. under /mnt/c/...), `astro dev` frequently fails to start within its
# 30s window because file-change polling and the content-collection glob are
# slow over the 9p/DrvFs filesystem. `astro build` also occasionally hits a
# transient `EACCES` renaming a freshly-written file into dist/ (a Windows
# file-lock race, not a real stale-directory problem) — clearing dist/ first
# and retrying once is usually enough.
#
# This script builds statically and serves the prerendered output directly,
# which sidesteps both issues. Note: this only serves prerendered pages —
# /api/ask is a server function and will 404 here. Test it against a real
# deployment (or `vercel dev`, if your machine doesn't hit the issues above).

set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${1:-4321}"

echo "Clearing any stale dist/ output..."
rm -rf dist

echo "Building..."
if ! npm run build; then
  echo "Build failed — retrying once after clearing dist/ again (transient EACCES workaround)..."
  rm -rf dist
  npm run build
fi

echo "Serving .vercel/output/static on http://localhost:$PORT ..."
cd .vercel/output/static
exec python3 -m http.server "$PORT"
