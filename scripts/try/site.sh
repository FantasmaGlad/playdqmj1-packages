#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 5 ]; then
  echo "usage: site.sh <admitted releases> <public key> <secret key> <seconds> <new tree>" >&2
  exit 2
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
admitted=$1
public=$(realpath "$2")
now=$4
[ -n "${UNSIGNED:-}" ] || node "$root/src/repository/build.ts" "$admitted" "$public" "$5"
tree=$(realpath "$5")
PACKAGES_SIGNING_KEY=$(cat "$3")
export PACKAGES_SIGNING_KEY

signs() {
  if command -v rpmsign > /dev/null; then
    "$@"
  else
    podman run --rm --name "packages-runner-$$" --network none --env PACKAGES_SIGNING_KEY --volume "$root:$root:ro" \
      --volume "$(dirname "$public"):$(dirname "$public"):ro" --volume "$tree:$tree" localhost/playdqmj1-packages-runner "$@"
  fi
}

[ -n "${UNSIGNED:-}" ] || signs "$root/scripts/sign/packages.sh" "$public" "$tree/releases.json" "$tree/rpm"
node "$root/src/repository/index.ts" "$admitted" "$tree" "$now"
signs "$root/scripts/sign/indexes.sh" "$public" "$tree/releases.json" "$tree" "$now"
