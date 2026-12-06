#!/bin/sh
# Vercel's build command (vercel.json). Builds the pages from assets/data/ and copies the site into dist/.
# If no Python is found, the committed pages are published as they are, so the site never goes down;
# the admin portal then reports that the update has not gone live.
set -e
PY=$(command -v python3 || command -v python3.12 || command -v python || true)
if [ -n "$PY" ]; then
  "$PY" --version
  "$PY" build/pages.py
else
  echo "No Python found: publishing the committed pages without rebuilding them."
fi
node tools/copy-dist.mjs
