#!/bin/sh
set -eu

if [ "$(git branch --show-current)" != main ] || [ -n "$(git status --porcelain)" ]; then
  echo "Use a clean checkout of main for production deployments." >&2
  exit 1
fi

pnpm docs:build
pnpm docs:check
git fetch origin refs/heads/main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse FETCH_HEAD)" ]; then
  echo "main changed. Update the checkout and verify CI before retrying." >&2
  exit 1
fi

pnpm exec cf deploy --prebuilt --message "$(git rev-parse HEAD)"
pnpm docs:smoke
