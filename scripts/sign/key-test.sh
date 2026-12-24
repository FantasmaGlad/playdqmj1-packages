#!/usr/bin/env bash
set -euo pipefail

unset CDPATH
sign=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT
keys=$work/keys
"$sign/../try/keys.sh" "$keys"
failures=0

report() {
  echo "$1: $2"
  [ "$1" = OK ] || failures=$((failures + 1))
}

use() {
  local public=$1
  (
    # shellcheck source=scripts/sign/key.sh
    . "$sign/key.sh"
    open_key "$public"
    echo content > "$work/content"
    sign 1600000000 --output "$work/content.sig" --detach-sign "$work/content"
    [ -z "${PACKAGES_SIGNING_KEY:-}" ] || fail "the secret stays in the environment"
    echo "signed by $subkey at $(signing_time 1600000000)"
  ) 2>&1
}

accepts() {
  local name=$1 output
  export PACKAGES_SIGNING_KEY=$2
  if output=$(use "$3") && [[ "$output" == "signed by "* ]]; then report OK "$name"; else report FAILED "$name: $output"; fi
}

refuses() {
  local name=$1 expected=$2 output
  export PACKAGES_SIGNING_KEY=$3
  if output=$(use "$4"); then
    report FAILED "$name: accepted"
  elif [[ "$output" == "ERROR: $expected"* ]]; then
    report OK "$name"
  else
    report FAILED "$name: $output"
  fi
}

first=$(cat "$keys/trusted-1.key")
second=$(cat "$keys/trusted-2.key")
accepts "the first subkey" "$first" "$keys/trusted.asc"
cp "$work/content.sig" "$work/first.sig"
accepts "the first subkey again" "$first" "$keys/trusted.asc"
if cmp -s "$work/content.sig" "$work/first.sig"; then report OK "the same content gives the same signature"; else report FAILED "two signatures of the same content differ"; fi
accepts "the spare subkey" "$second" "$keys/trusted.asc"
accepts "the spare subkey once the first is revoked" "$second" "$keys/revoked.asc"
refuses "no secret" "the secret PACKAGES_SIGNING_KEY is missing" "" "$keys/trusted.asc"
refuses "the subkey of another key" "the secret is not a part of the published key" "$(cat "$keys/stranger-1.key")" "$keys/trusted.asc"
refuses "a revoked subkey" "the subkey is revoked" "$first" "$keys/revoked.asc"
refuses "two subkeys" "the secret must hold one signing subkey" "$first"$'\n'"$second" "$keys/trusted.asc"
refuses "the primary key" "the secret holds the primary key" "$(cat "$keys/trusted-primary.key")" "$keys/trusted.asc"
[ "$failures" -eq 0 ]
