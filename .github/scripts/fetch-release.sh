#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 3 ]; then
  echo "usage: fetch-release.sh <new directory> <tag> <file>..." >&2
  exit 2
fi

directory=$1
tag=$2
shift 2
# shellcheck source=.github/scripts/release-names.sh
. "$(dirname "${BASH_SOURCE[0]}")/release-names.sh"
check_names "$@"

names=(SHA256SUMS SHA256SUMS.asc "$@" "${@/%/.sigstore.json}")
release=$(gh release view "$tag" --repo "$REPOSITORY" --json assets,isDraft,isPrerelease)
if [ "$(jq '.isDraft or .isPrerelease' <<< "$release")" != false ]; then
  fail "a draft or a prerelease"
fi
patterns=()
for name in "${names[@]}"; do
  size=$(jq --arg name "$name" '.assets[] | select(.name == $name) | .size' <<< "$release")
  [[ "$size" =~ ^[0-9]+$ ]] || fail "the release has no $name"
  [ "$size" -le "$MOST_BYTES" ] || fail "too large: $name"
  patterns+=(--pattern "$name")
done
mkdir -p "$(dirname "$directory")"
mkdir "$directory"
gh release download "$tag" --repo "$REPOSITORY" --dir "$directory" "${patterns[@]}"
