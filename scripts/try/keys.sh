#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: keys.sh <new directory>" >&2
  exit 2
fi
mkdir "$1"
keys=$(cd "$1" && pwd)
GNUPGHOME=$(mktemp -d)
export GNUPGHOME
trap 'gpgconf --kill all; rm -rf "${GNUPGHOME:?}"' EXIT
printf "%s\n" no-auto-check-trustdb quiet > "$GNUPGHOME/gpg.conf"

alone() {
  gpg --batch --quiet --no-tty --pinentry-mode loopback --passphrase '' "$@" 2> "$GNUPGHOME/log" || { cat "$GNUPGHOME/log" >&2 && return 1; }
}

create() {
  local name=$1 primary count=0
  alone --quick-generate-key "PlayDQMJ1 trial $name <$name@example.org>" ed25519 cert 1y
  primary=$(gpg --batch --list-keys --with-colons "$name@example.org" | awk -F: '$1 == "fpr" { print $10; exit }')
  alone --quick-add-key "$primary" ed25519 sign 1y
  alone --quick-add-key "$primary" ed25519 sign 1y
  gpg --batch --armor --export "$primary" > "$keys/$name.asc"
  while read -r subkey; do
    count=$((count + 1))
    alone --armor --export-secret-subkeys "$subkey!" > "$keys/$name-$count.key"
  done < <(gpg --batch --list-keys --with-colons "$primary" | awk -F: '$1 == "sub" { sub_key = 1 } $1 == "fpr" && sub_key { print $10; sub_key = 0 }')
}

revoke_first() {
  local primary
  primary=$(gpg --batch --list-keys --with-colons trusted@example.org | awk -F: '$1 == "fpr" { print $10; exit }')
  printf 'key 1\nrevkey\ny\n1\n\ny\nsave\n' | gpg --no-tty --yes --quiet --pinentry-mode loopback --passphrase '' --command-fd 0 --status-fd 1 --edit-key "$primary" > "$GNUPGHOME/log" 2>&1
  gpg --batch --armor --export "$primary" > "$keys/revoked.asc"
}

create trusted
alone --armor --export-secret-keys trusted@example.org > "$keys/trusted-primary.key"
create stranger
revoke_first
gpg --batch --show-keys --with-colons "$keys/revoked.asc" | grep -q '^sub:r:' || { echo "ERROR: the first subkey is not revoked" >&2 && exit 1; }
