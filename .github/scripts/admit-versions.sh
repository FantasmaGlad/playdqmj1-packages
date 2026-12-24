#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: RELEASES=<releases of decide.sh> admit-versions.sh <new directory>" >&2
  exit 2
fi
scripts=$(dirname "${BASH_SOURCE[0]}")
mkdir "$1"
while read -r version files <&3; do
  read -ra names <<< "$files"
  "$scripts/fetch-release.sh" "$1/$version" "v$version" "${names[@]}"
  "$scripts/admit-release.sh" "$1/$version" "v$version" "${names[@]}"
done 3< <(jq --raw-output '.[] | "\(.version) \(.files | join(" "))"' <<< "${RELEASES:?}")
echo "$RELEASES" > "$1/releases.json"
