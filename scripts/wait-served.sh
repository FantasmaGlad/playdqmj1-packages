#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: wait-served.sh <signed InRelease>" >&2
  exit 2
fi
readonly ADDRESS=https://packages.dqmj1.wiki/debian/dists/stable/InRelease ATTEMPTS=40 PAUSE=15
served=$(mktemp)
trap 'rm -f "$served"' EXIT
for ((attempt = 1; attempt <= ATTEMPTS; attempt++)); do
  if curl --fail --silent --show-error --proto '=https' --max-time 30 --max-filesize 65536 "$ADDRESS" -o "$served" && cmp --silent "$served" "$1"; then
    echo "the signed index is served"
    exit 0
  fi
  sleep "$PAUSE"
done
echo "ERROR: $ADDRESS is not the signed index after $((ATTEMPTS * PAUSE / 60)) minutes" >&2
exit 1
