#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 3 ]; then
  echo "usage: admit-release.sh <directory> <tag> <file>..." >&2
  exit 2
fi

readonly PRIMARY=7AF3AFFCF7102D5D244F1D6F73F4573A6E278260
export LC_ALL=C
unset CDPATH
directory=$1
tag=$2
shift 2
subjects=("$@")
# shellcheck source=.github/scripts/release-names.sh
. "$(dirname "${BASH_SOURCE[0]}")/release-names.sh"
key=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/release/playdqmj1-release-key.asc
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT

check_list() {
  local expected found large
  expected=$(printf '%s\n' SHA256SUMS SHA256SUMS.asc "${subjects[@]}" "${subjects[@]/%/.sigstore.json}" | sort)
  found=$(find "$directory" -mindepth 1 -printf '%P\n' | sort)
  diff <(echo "$expected") <(echo "$found") >&2 || fail "the files are not the expected ones"
  [ -z "$(find "$directory" -mindepth 1 \( ! -type f -o -empty \))" ] || fail "an entry is empty or not a regular file"
  large=$(find "$directory" -name 'SHA256SUMS*' -size "+${MOST_SUMS}c" -o -size "+${MOST_BYTES}c")
  [ -z "$large" ] || fail "too large: $large"
}

check_signature() {
  local status
  gpg --homedir "$work" --batch --quiet --dearmor --output "$work/key.gpg" "$key"
  status=$(gpgv --homedir "$work" --status-fd 1 --keyring "$work/key.gpg" "$directory/SHA256SUMS.asc" "$directory/SHA256SUMS" 2> "$work/gpgv") \
    || fail "SHA256SUMS has no valid signature: $(tail -n 1 "$work/gpgv")"
  grep -q "^\[GNUPG:\] VALIDSIG .* $PRIMARY\$" <<< "$status" || fail "SHA256SUMS is not signed by the release key"
  awk -v primary="$PRIMARY" '$2 == "NEWSIG" { good = 0 } $2 == "GOODSIG" { good = 1 } $2 == "VALIDSIG" && good && $NF == primary { found = 1 } END { exit !found }' <<< "$status" \
    || fail "SHA256SUMS is signed by a key that is expired or revoked"
}

list_sums() {
  local subject
  ! grep -qvE '^[0-9a-f]{64}  [A-Za-z0-9._-]+$' "$directory/SHA256SUMS" || fail "SHA256SUMS has a line that is not a checksum"
  for subject in "${subjects[@]}" "${subjects[@]/%/.sigstore.json}"; do
    awk -v name="$subject" '$2 == name { print; lines++ } END { exit lines != 1 }' "$directory/SHA256SUMS" >> "$work/sums" \
      || fail "SHA256SUMS does not list $subject once"
  done
}

check_sums() {
  (cd "$directory" && sha256sum --check --strict --quiet "$work/sums") || fail "a file does not match its checksum"
}

check_origin() {
  local subject identity="https://github.com/$REPOSITORY/.github/workflows/release.yml@refs/tags/$tag"
  for subject in "${subjects[@]}"; do
    gh attestation verify "$directory/$subject" --bundle "$directory/$subject.sigstore.json" --repo "$REPOSITORY" \
      --cert-identity "$identity" --source-ref "refs/tags/$tag" --deny-self-hosted-runners > "$work/origin" 2>&1 \
      || fail "$subject is not attested by $identity: $(tail -n 1 "$work/origin")"
  done
}

check_names "${subjects[@]}"
check_list
check_signature
list_sums
check_sums
check_origin
check_sums
echo "$tag admitted: ${subjects[*]}"
