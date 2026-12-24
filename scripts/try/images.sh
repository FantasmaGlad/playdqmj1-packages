#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
for image in "$@"; do
  "$root/scripts/try/build-image.sh" "playdqmj1-packages-$image" --platform "linux/$(uname -m)" --file "$root/containers/$image.Containerfile" "$root/containers"
done
