#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "usage: build-image.sh <image> <option of podman build>..." >&2
  exit 2
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
image=$1
shift
export CONTAINERS_REGISTRIES_CONF=$root/containers/registries.conf
log=$(mktemp)
trap 'rm -f "$log"' EXIT
"$root/scripts/try/retry.sh" "$log" "the image $image" podman build --network host --quiet --tag "localhost/$image" "$@"
