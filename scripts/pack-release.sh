#!/usr/bin/env bash
set -euo pipefail
source_dir=$1
destination=$2
mkdir -p "$destination"
cd "$source_dir"
pnpm install --frozen-lockfile --ignore-scripts --filter i18n-at
pnpm --filter i18n-at typecheck
pnpm --filter i18n-at test --run
pnpm --filter i18n-at build
cd packages/core
npm pack --ignore-scripts --pack-destination "$destination"
