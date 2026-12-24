#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
work=$(mktemp -d)
trap 'podman --root "$work/storage" --runroot "$work/run" system reset --force > /dev/null 2>&1; rm -rf "${work:?}"' EXIT
sed 's|^location = "docker\.io/|location = "docker.invalid/|' "$root/containers/registries.conf" > "$work/registries.conf"
export CONTAINERS_REGISTRIES_CONF=$work/registries.conf
[ "$(grep -c docker.invalid "$work/registries.conf")" -eq 2 ]
mapfile -t images < <(grep -hoE 'docker\.io/[^ ]+@sha256:[0-9a-f]{64}' "$root"/containers/*.Containerfile | sed 's/:[^:@]*@/@/' | sort -u)
for image in "${images[@]}"; do
  podman --root "$work/storage" --runroot "$work/run" pull --quiet "$image" > "$work/log" 2>&1 || { cat "$work/log" >&2 && echo "ERROR: $image needs docker.io" >&2 && exit 1; }
  podman --root "$work/storage" --runroot "$work/run" rmi --force "$image" > /dev/null
  echo "$image: found without docker.io"
done
