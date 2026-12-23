#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 3 ]; then
  echo "usage: fetch-release.sh <new directory> <tag> <file>..." >&2
  exit 2
fi

readonly REPOSITORY=FantasmaGlad/playdqmj1-client
directory=$1
tag=$2
shift 2

state=$(gh release view "$tag" --repo "$REPOSITORY" --json isDraft,isPrerelease --jq 'if .isDraft then "a draft" elif .isPrerelease then "a prerelease" else "published" end')
if [ "$state" != published ]; then
  echo "ERROR: $tag is $state" >&2
  exit 1
fi

patterns=(--pattern SHA256SUMS --pattern SHA256SUMS.asc)
for file in "$@"; do
  patterns+=(--pattern "$file" --pattern "$file.sigstore.json")
done
mkdir -p "$(dirname "$directory")"
mkdir "$directory"
gh release download "$tag" --repo "$REPOSITORY" --dir "$directory" "${patterns[@]}"
