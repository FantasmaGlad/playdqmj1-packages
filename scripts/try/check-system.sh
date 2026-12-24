#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: RENEWAL=<true or false> check-system.sh <trial> <system>" >&2
  exit 2
fi
readonly OUTAGE=75
status=0
"$(dirname "${BASH_SOURCE[0]}")/run.sh" "$1" "$2" || status=$?
if [ "$status" -eq "$OUTAGE" ] && [ "${RENEWAL:?}" = true ]; then
  echo "::warning title=$2::no mirror answers: the renewal goes on without this system"
  exit 0
fi
exit "$status"
