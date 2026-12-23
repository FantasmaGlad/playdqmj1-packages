#!/usr/bin/env bash
set -euo pipefail

readonly TAG=v0.1.1 FILE=playdqmj1_arm64.deb PRIMARY=7AF3AFFCF7102D5D244F1D6F73F4573A6E278260
export LC_ALL=C
scripts=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
work=$(mktemp -d)
trap 'gpgconf --homedir "$work/home" --kill all; rm -rf "${work:?}"' EXIT
export GNUPGHOME=$work/home
failures=0

report() {
  echo "$1: $2"
  [ "$1" = OK ] || failures=$((failures + 1))
}

admits() {
  local name=$1 output
  shift
  if output=$("$@" 2>&1) && [[ "$output" == *" admitted: "* ]]; then report OK "$name"; else report FAILED "$name: $output"; fi
}

refuses() {
  local name=$1 expected=$2 output
  shift 2
  if output=$("$@" 2>&1); then
    report FAILED "$name: accepted"
  elif [[ "$output" == *"ERROR: "*"$expected"* ]]; then
    report OK "$name"
  else
    report FAILED "$name: $output"
  fi
}

copy() {
  rm -rf "$work/case"
  cp -r "$work/release" "$work/case"
}

sum() {
  (cd "$work/case" && sha256sum -- "$FILE" "$FILE.sigstore.json" > SHA256SUMS)
}

sign() {
  rm "$work/case/SHA256SUMS.asc"
  gpg --batch --quiet --armor --local-user "$1" --detach-sign --output "$work/case/SHA256SUMS.asc" "$work/case/SHA256SUMS"
}

create_keys() {
  local name
  mkdir -m 0700 "$GNUPGHOME"
  for name in stranger revoked; do
    gpg --batch --quiet --passphrase '' --quick-generate-key "$name <$name@example.org>" ed25519 sign 1d 2> "$work/log"
  done
  stranger=$(fingerprint stranger)
  revoked=$(fingerprint revoked)
}

fingerprint() {
  gpg --batch --with-colons --list-keys "$1" | awk -F: '$1 == "fpr" { print $10; exit }'
}

trust() {
  mkdir -p "$work/$1/scripts" "$work/$1/release"
  gpg --batch --quiet --armor --export "$2" > "$work/$1/release/playdqmj1-release-key.asc"
  sed "s/$PRIMARY/$3/" "$scripts/admit-release.sh" > "$work/$1/scripts/admit-release.sh"
  chmod +x "$work/$1/scripts/admit-release.sh"
}

check_names() {
  local tag
  for tag in v0.1 0.1.1 v01.2.3 v1.2.3-rc.1 v123456.0.0 "v0.1.1 "; do
    refuses "the tag '$tag'" "not a tag" "$admit" "$work/release" "$tag" "$FILE"
  done
  refuses "a file outside the directory" "not the name of a release file" "$admit" "$work/release" "$TAG" ../playdqmj1
}

check_list() {
  local file
  for file in "$FILE" "$FILE.sigstore.json" SHA256SUMS SHA256SUMS.asc; do
    copy && rm "$work/case/$file"
    refuses "no $file" "not the expected ones" "$admit" "$work/case" "$TAG" "$FILE"
    : > "$work/case/$file"
    refuses "an empty $file" "empty or not a regular file" "$admit" "$work/case" "$TAG" "$FILE"
  done
  copy && : > "$work/case/playdqmj1.x86_64.rpm"
  refuses "one file more" "not the expected ones" "$admit" "$work/case" "$TAG" "$FILE"
  copy && ln -sf "$work/release/$FILE" "$work/case/$FILE"
  refuses "a link" "empty or not a regular file" "$admit" "$work/case" "$TAG" "$FILE"
  copy && truncate --size 65537 "$work/case/SHA256SUMS"
  refuses "a list of checksums over 64 KiB" "too large" "$admit" "$work/case" "$TAG" "$FILE"
  copy && truncate --size 67108865 "$work/case/$FILE"
  refuses "a file over 64 MiB" "too large" "$admit" "$work/case" "$TAG" "$FILE"
}

check_signature() {
  copy && echo >> "$work/case/$FILE"
  refuses "an altered file" "does not match its checksum" "$admit" "$work/case" "$TAG" "$FILE"
  sum
  refuses "an altered file and its checksum" "no valid signature" "$admit" "$work/case" "$TAG" "$FILE"
  sign "$stranger"
  refuses "checksums signed by an unknown key" "no valid signature" "$admit" "$work/case" "$TAG" "$FILE"
  trust replaced "$stranger" "$PRIMARY"
  refuses "another key in the place of the release key" "not signed by the release key" "$work/replaced/scripts/admit-release.sh" "$work/case" "$TAG" "$FILE"
  trust forged "$stranger" "$stranger"
  refuses "an altered file signed by the expected key" "not attested" "$work/forged/scripts/admit-release.sh" "$work/case" "$TAG" "$FILE"
  sign "$revoked"
  sed 's/^:-----/-----/' "$GNUPGHOME/openpgp-revocs.d/$revoked.rev" | gpg --batch --quiet --import
  trust revoked "$revoked" "$revoked"
  refuses "checksums signed by a revoked key" "expired or revoked" "$work/revoked/scripts/admit-release.sh" "$work/case" "$TAG" "$FILE"
}

check_sums() {
  local forged=$work/forged/scripts/admit-release.sh
  copy && sum && sign "$stranger"
  admits "checksums of the release under the expected key" "$forged" "$work/case" "$TAG" "$FILE"
  echo "$FILE" >> "$work/case/SHA256SUMS" && sign "$stranger"
  refuses "a line that is not a checksum" "not a checksum" "$forged" "$work/case" "$TAG" "$FILE"
  sum && sed -i 1p "$work/case/SHA256SUMS" && sign "$stranger"
  refuses "a file listed twice" "does not list $FILE once" "$forged" "$work/case" "$TAG" "$FILE"
  sum && sed -i 1d "$work/case/SHA256SUMS" && sign "$stranger"
  refuses "a file that is not listed" "does not list $FILE once" "$forged" "$work/case" "$TAG" "$FILE"
}

check_origin() {
  local forged=$work/forged/scripts/admit-release.sh
  refuses "the files of another version" "not attested" "$admit" "$work/release" v0.1.0 "$FILE"
  copy && echo '{}' > "$work/case/$FILE.sigstore.json" && sum && sign "$stranger"
  refuses "an attestation without a signature" "not attested" "$forged" "$work/case" "$TAG" "$FILE"
}

admit=$scripts/admit-release.sh
create_keys
"$scripts/fetch-release.sh" "$work/release" "$TAG" "$FILE"
admits "the published release" "$admit" "$work/release" "$TAG" "$FILE"
check_names
check_list
check_signature
check_sums
check_origin
[ "$failures" -eq 0 ]
