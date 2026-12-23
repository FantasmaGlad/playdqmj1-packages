#!/usr/bin/env bash
set -euo pipefail
readonly REPOSITORY=FantasmaGlad/playdqmj1-client
readonly SUITE=https://packages.dqmj1.wiki/debian/dists/stable
readonly MOST_BYTES=65536
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT

gh api --paginate "repos/$REPOSITORY/releases?per_page=100" \
  --jq '.[] | select((.draft or .prerelease) | not) | {tag: .tag_name, published: .published_at, files: [.assets[].name]}' > "$work/releases"

for file in InRelease main/binary-amd64/Packages; do
  if ! curl --fail --silent --show-error --proto '=https' --retry 3 --max-time 30 --max-filesize "$MOST_BYTES" "$SUITE/$file" -o "$work/download"; then
    echo "::warning title=Served index::$SUITE/$file cannot be read" >&2
    continue
  fi
  mv "$work/download" "$work/${file##*/}"
done

node "$root/src/release/decide.ts" "$work" > "$work/decision"
tee -a "${GITHUB_OUTPUT:-/dev/null}" < "$work/decision"
