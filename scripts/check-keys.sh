#!/usr/bin/env bash
set -euo pipefail
minimum_days=${1:-1}
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
GNUPGHOME=$(mktemp -d)
export GNUPGHOME
trap 'gpgconf --kill all; rm -rf "${GNUPGHOME:?}"' EXIT

require_time_left() {
  local name=$1 until=$2 left
  left=$(((until - $(date +%s)) / 86400))
  echo "$name: $left days left"
  if [ "$left" -lt "$minimum_days" ]; then
    echo "$name: less than $minimum_days days left" >&2
    exit 1
  fi
}

check_key() {
  local file=$1 expected=$2 listing
  listing=$(gpg --batch --quiet --show-keys --with-colons "$root/$file")
  if [ "$(awk -F: '$1 == "fpr" { print $10; exit }' <<<"$listing")" != "$expected" ]; then
    echo "$file: unexpected fingerprint" >&2
    exit 1
  fi
  while read -r until; do
    require_time_left "$file" "$until"
  done < <(awk -F: '$1 == "pub" || $1 == "sub" { print $7 }' <<<"$listing")
}

check_key .github/release/playdqmj1-release-key.asc 7AF3AFFCF7102D5D244F1D6F73F4573A6E278260
