#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: [RELEASES=<releases of decide.sh>] admit-versions.sh <directory, new with RELEASES>" >&2
  exit 2
fi
scripts=$(dirname "${BASH_SOURCE[0]}")
if [ -n "${RELEASES:-}" ]; then
  mkdir "$1"
  echo "$RELEASES" > "$1/releases.json"
fi
while read -r version files <&3; do
  read -ra names <<< "$files"
  [ -z "${RELEASES:-}" ] || "$scripts/fetch-release.sh" "$1/$version" "v$version" "${names[@]}"
  "$scripts/admit-release.sh" "$1/$version" "v$version" "${names[@]}"
done 3< <(jq --raw-output '.[] | "\(.version) \(.files | join(" "))"' "$1/releases.json")
