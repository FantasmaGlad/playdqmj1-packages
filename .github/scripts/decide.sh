#!/usr/bin/env bash
set -euo pipefail
unset CDPATH
readonly REPOSITORY=FantasmaGlad/playdqmj1-client
readonly SUITE=https://packages.dqmj1.wiki/debian/dists/stable
readonly MOST_BYTES=65536
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT

gh api --paginate "repos/$REPOSITORY/releases?per_page=100" \
  --jq '.[] | select((.draft or .prerelease) | not) | {tag: .tag_name, published: .published_at, files: [.assets[].name]}' > "$work/releases"

served=(InRelease main/binary-amd64/Packages)
if [ "${1:-}" = --new-site ]; then
  touch "$work/InRelease.absent" "$work/Packages.absent"
  served=()
fi
for file in "${served[@]}"; do
  code=$(curl --silent --show-error --proto '=https' --retry 3 --max-time 30 --max-filesize "$MOST_BYTES" --write-out '%{http_code}' "$SUITE/$file" -o "$work/download") || code="no"
  case $code in
    200) mv "$work/download" "$work/${file##*/}" ;;
    404) touch "$work/${file##*/}.absent" ;;
    *) echo "::warning title=Served index::$SUITE/$file cannot be read, $code answer" >&2 ;;
  esac
done

node "$root/src/release/decide.ts" "$work" > "$work/decision"
tee -a "${GITHUB_OUTPUT:-/dev/null}" < "$work/decision"
