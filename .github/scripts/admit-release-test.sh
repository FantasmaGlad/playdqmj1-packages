#!/usr/bin/env bash
set -euo pipefail

readonly TAG=v0.1.1 FILE=playdqmj1_arm64.deb SECOND=playdqmj1.aarch64.rpm PRIMARY=7AF3AFFCF7102D5D244F1D6F73F4573A6E278260
export LC_ALL=C
unset CDPATH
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
  (cd "$work/case" && sha256sum -- "$FILE" "$SECOND" "$FILE.sigstore.json" "$SECOND.sigstore.json" > SHA256SUMS)
}

sign() {
  local key signers=()
  rm "$work/case/SHA256SUMS.asc"
  for key in "$@"; do signers+=(--local-user "$key"); done
  gpg --batch --quiet --armor "${signers[@]}" --detach-sign --output "$work/case/SHA256SUMS.asc" "$work/case/SHA256SUMS"
}

create_keys() {
  local name
  mkdir -m 0700 "$GNUPGHOME"
  echo no-auto-check-trustdb > "$GNUPGHOME/gpg.conf"
  for name in stranger revoked; do
    gpg --batch --quiet --passphrase '' --quick-generate-key "$name <$name@example.org>" ed25519 sign 1d 2> "$work/log"
  done
  gpg --batch --quiet --passphrase '' --faked-system-time 20200101T000000 --quick-generate-key "expired <expired@example.org>" ed25519 sign 1d 2> "$work/log"
  expired=$(fingerprint expired)
  stranger=$(fingerprint stranger)
  revoked=$(fingerprint revoked)
}

fingerprint() {
  gpg --batch --with-colons --list-keys "$1" | awk -F: '$1 == "fpr" { print $10; exit }'
}

trust() {
  mkdir -p "$work/$1/scripts" "$work/$1/release"
  cp "$scripts/release-names.sh" "$work/$1/scripts/"
  gpg --batch --quiet --armor --export "${@:3}" > "$work/$1/release/playdqmj1-release-key.asc"
  sed "s/$PRIMARY/$2/" "$scripts/admit-release.sh" > "$work/$1/scripts/admit-release.sh"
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
    refuses "no $file" "not the expected ones" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
    : > "$work/case/$file"
    refuses "an empty $file" "empty or not a regular file" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  done
  copy && : > "$work/case/playdqmj1.x86_64.rpm"
  refuses "one file more" "not the expected ones" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  copy && ln -sf "$work/release/$FILE" "$work/case/$FILE"
  refuses "a link" "empty or not a regular file" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  copy && truncate --size 65537 "$work/case/SHA256SUMS"
  refuses "a list of checksums over 64 KiB" "too large" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  copy && truncate --size 67108865 "$work/case/$FILE"
  refuses "a file over 64 MiB" "too large" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
}

check_signature() {
  copy && echo >> "$work/case/$SECOND"
  refuses "an altered second file" "does not match its checksum" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  copy && echo >> "$work/case/$FILE"
  refuses "an altered file" "does not match its checksum" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  sum
  refuses "an altered file and its checksum" "no valid signature" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  sign "$stranger"
  refuses "checksums signed by an unknown key" "no valid signature" "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  trust replaced "$PRIMARY" "$stranger"
  refuses "another key in the place of the release key" "not signed by the release key" "$work/replaced/scripts/admit-release.sh" "$work/case" "$TAG" "$FILE" "$SECOND"
  trust forged "$stranger" "$stranger"
  refuses "an altered file signed by the expected key" "not attested" "$work/forged/scripts/admit-release.sh" "$work/case" "$TAG" "$FILE" "$SECOND"
  sign "$stranger" "$revoked"
  sed 's/^:-----/-----/' "$GNUPGHOME/openpgp-revocs.d/$revoked.rev" | gpg --batch --quiet --import
  trust joined "$revoked" "$revoked" "$stranger"
  refuses "a revoked signature of the expected key beside a good one" "expired or revoked" "$work/joined/scripts/admit-release.sh" "$work/case" "$TAG" "$FILE" "$SECOND"
  gpg --batch --quiet --yes --armor --local-user "$expired" --faked-system-time 20200101T000100 --detach-sign --output "$work/case/SHA256SUMS.asc" "$work/case/SHA256SUMS" 2> "$work/log"
  trust expired "$expired" "$expired"
  refuses "checksums signed by an expired key" "expired or revoked" "$work/expired/scripts/admit-release.sh" "$work/case" "$TAG" "$FILE" "$SECOND"
}

check_sums() {
  local forged=$work/forged/scripts/admit-release.sh
  copy && sum && sign "$stranger"
  admits "checksums of the release under the expected key" "$forged" "$work/case" "$TAG" "$FILE" "$SECOND"
  echo "$FILE" >> "$work/case/SHA256SUMS" && sign "$stranger"
  refuses "a line that is not a checksum" "not a checksum" "$forged" "$work/case" "$TAG" "$FILE" "$SECOND"
  sum && sed -i 1p "$work/case/SHA256SUMS" && sign "$stranger"
  refuses "a file listed twice" "does not list $FILE once" "$forged" "$work/case" "$TAG" "$FILE" "$SECOND"
  sum && sed -i 1d "$work/case/SHA256SUMS" && sign "$stranger"
  refuses "a file that is not listed" "does not list $FILE once" "$forged" "$work/case" "$TAG" "$FILE" "$SECOND"
}

check_origin() {
  local forged=$work/forged/scripts/admit-release.sh
  refuses "the files of another version" "not attested" "$admit" "$work/release" v0.1.0 "$FILE" "$SECOND"
  copy && echo >> "$work/case/$SECOND" && sum && sign "$stranger"
  refuses "a second file without its attestation" "$SECOND is not attested" "$forged" "$work/case" "$TAG" "$FILE" "$SECOND"
  copy && echo '{}' > "$work/case/$FILE.sigstore.json" && sum && sign "$stranger"
  refuses "an attestation without a signature" "not attested" "$forged" "$work/case" "$TAG" "$FILE" "$SECOND"
}

with_gh() {
  local body=$1
  shift
  mkdir -p "$work/bin"
  printf '#!/usr/bin/env bash\n%s\n' "$body" > "$work/bin/gh"
  chmod +x "$work/bin/gh"
  REAL=$(command -v gh) WORK=$work PATH="$work/bin:$PATH" "$@"
}

check_commands() {
  local option options=("--repo FantasmaGlad/playdqmj1-client" "--source-ref refs/tags/$TAG" "--deny-self-hosted-runners"
    "--cert-identity https://github.com/FantasmaGlad/playdqmj1-client/.github/workflows/release.yml@refs/tags/$TAG")
  # shellcheck disable=SC2016
  admits "the attestation of each file" with_gh 'echo "$*" >> "$WORK/attested"; exec "$REAL" "$@"' "$admit" "$work/release" "$TAG" "$FILE" "$SECOND"
  for option in "${options[@]}"; do
    if [ "$(grep -cF -- "$option" "$work/attested")" -eq 2 ]; then report OK "${option%% *} is asked for each file"; else report FAILED "${option%% *} is not asked for each file"; fi
  done
  copy
  # shellcheck disable=SC2016
  refuses "a file that changes after its attestation" "does not match its checksum" with_gh 'echo >> "$3"' "$admit" "$work/case" "$TAG" "$FILE" "$SECOND"
  (cd "$work" && export CDPATH=$work/release && mkdir -p release/case && cp release/SHA* release/playdqmj1* release/case/ && echo >> "case/$FILE" \
    && refuses "an altered file under CDPATH" "does not match its checksum" "$admit" case "$TAG" "$FILE" "$SECOND"; [ "$failures" -eq 0 ]) || failures=$((failures + 1))
  rm -r "$work/release/case"
}

published() {
  jq --null-input --argjson draft "$1" --argjson prerelease "$2" --argjson size "$3" --arg names "$4" \
    '{isDraft: $draft, isPrerelease: $prerelease, assets: [$names | split(" ")[] | {name: ., size: $size}]}' > "$work/view"
}

check_fetch() {
  local fetch=$scripts/fetch-release.sh all="$FILE $FILE.sigstore.json SHA256SUMS SHA256SUMS.asc"
  # shellcheck disable=SC2016
  local gh='[ "$2" = view ] && cat "$WORK/view" && exit; echo "downloaded" >&2; exit 1'
  refuses "a download without a tag" "not a tag" with_gh "$gh" "$fetch" "$work/none" "" "$FILE"
  refuses "a download outside the release" "not the name of a release file" with_gh "$gh" "$fetch" "$work/none" "$TAG" ../playdqmj1
  published true false 1 "$all"
  refuses "a draft" "a draft or a prerelease" with_gh "$gh" "$fetch" "$work/none" "$TAG" "$FILE"
  published false true 1 "$all"
  refuses "a prerelease" "a draft or a prerelease" with_gh "$gh" "$fetch" "$work/none" "$TAG" "$FILE"
  published false false 1 "$FILE SHA256SUMS SHA256SUMS.asc"
  refuses "a release without an attestation" "has no $FILE.sigstore.json" with_gh "$gh" "$fetch" "$work/none" "$TAG" "$FILE"
  published false false 67108865 "$all"
  refuses "a download over 64 MiB" "too large" with_gh "$gh" "$fetch" "$work/none" "$TAG" "$FILE"
}

admit=$scripts/admit-release.sh
create_keys
"$scripts/fetch-release.sh" "$work/release" "$TAG" "$FILE" "$SECOND"
admits "the published release" "$admit" "$work/release" "$TAG" "$FILE" "$SECOND"
check_names
check_list
check_signature
check_sums
check_origin
check_commands
check_fetch
[ "$failures" -eq 0 ]
