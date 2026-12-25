#!/usr/bin/env bash
set -euo pipefail

# Absolute path to parent directory
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Ensure clean working tree
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Working tree is not clean. Commit all changes before packaging." >&2
  exit 1
fi

# Output path, e.g. dist/tab-stasis-v1.2.3.zip
version="$(node -p "require('./src/manifest.json').version")"
out="dist/tab-stasis-v${version}.zip"
mkdir -p dist
rm -f "$out"

# Archive only committed runtime files from src/, with manifest.json and LICENSE at the ZIP root.
git archive --format=zip --add-file=LICENSE HEAD:src -o "$out"
entries="$(unzip -Z1 "$out")"
if ! grep -qx "manifest.json" <<< "$entries"; then
  echo "Packaging error: manifest.json is not at the ZIP root." >&2
  exit 1
fi

# Print summary
echo "Packaged $out"
echo "Commit: $(git rev-parse HEAD)"

if command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "$out"
else
  sha256sum "$out"
fi

echo "Contents:"
printf '%s\n' "$entries"
