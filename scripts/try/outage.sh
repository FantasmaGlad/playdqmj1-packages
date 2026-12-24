#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: outage.sh <log>" >&2
  exit 2
fi
readonly CAUSES="Operation too slow|[Cc]url error \((5|6|7|28|35|52|56)\)|Could not resolve host|Temporary failure (in name )?resolv|Could not connect to|Connection (failed|timed out|reset by peer)|Timeout exceeded when accessing|i/o timeout|TLS handshake timeout|no such host|[Rr]equesting bearer token: .*(403|429|5[0-9]{2})|toomanyrequests|(returned error|status code|HTTP):? 5[0-9]{2}|^E: Failed to fetch .* 5[0-9]{2} "
cause=$(grep -vE 'packages\.dqmj1\.wiki|127\.0\.0\.1|^sudo: unable to resolve host' "$1" | grep -oE -m 1 "$CAUSES") || exit 1
echo "$cause"
