#!/bin/sh
# Vercel's build command (vercel.json). Builds the pages from assets/data/ and copies the site into dist/.
set -e
node --version
node build/build.mjs
node tools/copy-dist.mjs
