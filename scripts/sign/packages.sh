#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: packages.sh <public key> <releases.json> <directory of RPM packages>" >&2
  exit 2
fi
# shellcheck source=scripts/sign/key.sh
. "$(dirname "${BASH_SOURCE[0]}")/key.sh"
open_key "$1"

while read -r version published; do
  packages=("$3"/*/playdqmj1-"$version"-1.*.rpm)
  [ "${#packages[@]}" -eq 2 ] && [ -f "${packages[0]}" ] || fail "$version has no RPM package for two architectures"
  rpmsign --define "_gpg_name $subkey!" --define "__gpg $(command -v gpg)" --define "_gpg_digest_algo sha256" \
    --define "_gpg_sign_cmd_extra_args --faked-system-time=$(signing_time "$published")!" --addsign "${packages[@]}" > "$GNUPGHOME/log" 2>&1 \
    || fail "$(cat "$GNUPGHOME/log")"
done < <(jq --raw-output '.[] | "\(.version) \(.published)"' "$2")
