#!/usr/bin/env bash
set -euo pipefail

unset CDPATH
readonly RELEASE=7AF3AFFCF7102D5D244F1D6F73F4573A6E278260
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
work=$(mktemp -d)
export GNUPGHOME=$work/home
trap 'gpgconf --kill all; rm -rf "${work:?}"' EXIT
mkdir -m 0700 "$GNUPGHOME"
echo no-auto-check-trustdb > "$GNUPGHOME/gpg.conf"
mkdir -p "$work/copy/scripts" "$work/copy/.github/release"
cp -r "$root/public" "$work/copy/"
file=$work/copy/.github/release/playdqmj1-release-key.asc
failures=0

says() {
  local name=$1 expected=$2 output
  shift 2
  output=$("$work/copy/scripts/check-keys.sh" "$@" 2>&1) || output="refused, $output"
  if [[ "$output" =~ $expected ]]; then echo "OK: $name"; else echo "FAILED: $name: $output" && failures=$((failures + 1)); fi
}

expects() {
  sed "s/$RELEASE/$1/" "$root/scripts/check-keys.sh" > "$work/copy/scripts/check-keys.sh"
  chmod +x "$work/copy/scripts/check-keys.sh"
}

expects "$RELEASE"
cp "$root/.github/release/playdqmj1-release-key.asc" "$file"
says "the release key" "^[^,]* days left"
says "a key that expires too soon" "^refused, .*less than 9999 days left" 9999
gpg --batch --quiet --passphrase '' --quick-generate-key "trial <trial@example.org>" ed25519 sign 30d 2> "$work/log"
trial=$(gpg --batch --with-colons --list-keys trial | awk -F: '$1 == "fpr" { print $10; exit }')
gpg --batch --armor --export trial > "$work/trial.asc"
cat "$work/trial.asc" >> "$file"
says "a second key after the release key" "^refused, .*not the expected key, alone"
cp "$work/trial.asc" "$file"
says "another key" "^refused, .*not the expected key, alone"
expects "$trial"
says "the expected key of the trial" "release-key.asc: (29|30) days left"
sed 's/^:-----/-----/' "$GNUPGHOME/openpgp-revocs.d/$trial.rev" | gpg --batch --quiet --import 2> "$work/log"
gpg --batch --armor --export trial > "$file"
says "a revoked key" "^refused, .*revoked"
[ "$failures" -eq 0 ]
