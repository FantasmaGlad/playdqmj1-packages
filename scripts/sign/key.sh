#!/usr/bin/env bash

fail() {
  echo "ERROR: $1" >&2
  exit 1
}

field() {
  awk -F: -v record="$1" -v field="$2" '$1 == record { print $field }'
}

open_key() {
  local public=$1 secret published primary
  [ -n "${PACKAGES_SIGNING_KEY:-}" ] || fail "the secret PACKAGES_SIGNING_KEY is missing"
  GNUPGHOME=$(mktemp -d)
  export GNUPGHOME
  trap 'gpgconf --kill all; rm -rf "${GNUPGHOME:?}"' EXIT
  gpg --batch --quiet --import <<< "$PACKAGES_SIGNING_KEY" 2> "$GNUPGHOME/log" || fail "$(cat "$GNUPGHOME/log")"
  unset PACKAGES_SIGNING_KEY
  published=$(gpg --batch --show-keys --with-colons "$public")
  primary=$(field fpr 10 <<< "$published" | head -n 1)
  secret=$(gpg --batch --list-secret-keys --with-colons)
  [ "$(field fpr 10 <<< "$secret" | head -n 1)" = "$primary" ] || fail "the secret is not a part of the published key"
  [ "$(field sec 15 <<< "$secret")" = "#" ] || fail "the secret holds the primary key, which stays offline"
  subkey=$(awk -F: '$1 == "ssb" { held = $15 == "+" } $1 == "fpr" && held { print $10; held = 0 }' <<< "$secret")
  [[ "$subkey" =~ ^[0-9A-F]{40}$ ]] || fail "the secret must hold one signing subkey"
  subkey_state=$(awk -F: -v id="${subkey:24}" '$1 == "sub" && $5 == id { print $2 }' <<< "$published")
  if [[ "$subkey_state" =~ ^[eir]$ ]] || ! grep -q ":$subkey:" <<< "$published"; then
    fail "the subkey is revoked, expired or absent from the published key"
  fi
  subkey_created=$(awk -F: -v id="${subkey:24}" '$1 == "sub" && $5 == id { print $6 }' <<< "$published")
}

signing_time() {
  echo "$(($1 > subkey_created ? $1 : subkey_created))"
}

sign() {
  local date=$1
  shift
  gpg --batch --yes --digest-algo SHA256 --faked-system-time "$(signing_time "$date")!" --local-user "$subkey!" "$@" 2> "$GNUPGHOME/log" \
    || fail "$(cat "$GNUPGHOME/log")"
}
