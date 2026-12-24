#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
for image in "$@"; do
  podman build --network host --quiet --platform "linux/$(uname -m)" --tag "localhost/playdqmj1-packages-$image" --file "$root/containers/$image.Containerfile" "$root/containers"
done
