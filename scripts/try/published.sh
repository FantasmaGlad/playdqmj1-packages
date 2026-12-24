#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: published.sh <signed tree> <public key> <new trial>" >&2
  exit 2
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
mkdir "$3" "$3/sites"
trial=$(realpath "$3")
cp -r "$1" "$trial/sites/new"
cp "$2" "$trial/sites/new/playdqmj1.asc"
"$root/scripts/try/certificate.sh" "$trial/certificate"
jq --raw-output '.[0].version, (.[1].version // "")' "$1/releases.json" > "$trial/versions"
fingerprint=$(gpg --batch --show-keys --with-colons "$2" | awk -F: '$1 == "fpr" { print $10; exit }')
previous=$(sed -n 2p "$trial/versions")
node "$root/src/channels/write-commands.ts" "$trial/commands" "$fingerprint" ${previous:+"$previous"}
