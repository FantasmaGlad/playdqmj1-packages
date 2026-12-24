#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 3 ]; then
  echo "usage: retry.sh <log> <name> <command> [<parameter>...]" >&2
  exit 2
fi
readonly OUTAGE=75
scripts=$(dirname "${BASH_SOURCE[0]}")
log=$1
name=$2
shift 2
for pause in ${PAUSES:-30 120 0}; do
  if "$@" > "$log" 2>&1; then
    exit 0
  fi
  cat "$log" >&2
  if ! cause=$("$scripts/outage.sh" "$log"); then
    echo "ERROR: $name fails" >&2
    exit 1
  fi
  echo "$name: a mirror does not answer ($cause)" >&2
  sleep "$pause"
done
echo "ERROR: $name: no mirror answers after every attempt ($cause)" >&2
exit "$OUTAGE"
