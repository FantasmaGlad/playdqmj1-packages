#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "usage: run.sh <trial> <system> [<try>...]" >&2
  exit 2
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
trial=$(realpath "$1")
system=$2
shift 2
case $system in
  debian-* | ubuntu-*) channel=apt ;;
  fedora-* | almalinux-*) channel=dnf ;;
  leap-* | tumbleweed) channel=zypper ;;
  arch) channel=pacman ;;
  *) echo "ERROR: unknown system $system" >&2 && exit 2 ;;
esac
tries=("$@")
if [ "${#tries[@]}" -eq 0 ]; then
  mapfile -t tries < <(awk -v channel="$channel" '$1 == channel { print $2 }' "$root/scripts/try/refusals.txt")
  tries=(life revoked-spare "${tries[@]}")
fi
target=$channel
network=none
if [ -n "${ONLINE:-}" ]; then
  target=$channel-online
  network=private
  tries=(life)
fi
architecture=${ARCHITECTURE:-$(uname -m)}
platform=linux/$(sed 's/x86_64/amd64/; s/aarch64/arm64/' <<< "$architecture")
image=localhost/playdqmj1-packages-$target:$system-$architecture
name=packages-try-$system-$architecture-$$
work=$(mktemp -d)
mkdir "$work/context" "$work/site"
trap 'podman rm --force --depend --time 0 "$name" > /dev/null; rm -rf "${work:?}"' EXIT

cp "$trial/certificate/authority.crt" "$trial"/sites/new/debian/pool/main/p/playdqmj1/*.deb "$trial/sites/new/rpm/$architecture"/*.rpm \
  "$trial/sites/new/arch/$architecture"/*.pkg.tar.zst "$work/context/"
podman build --network host --quiet --platform "$platform" --build-arg "SYSTEM=$system" --target "$target" --tag "$image" \
  --file "$root/containers/try.Containerfile" "$work/context" > "$work/log" 2>&1 || { cat "$work/log" >&2 && exit 1; }

"$root/scripts/try/images.sh" web > /dev/null
podman run --detach --rm --name "$name" --hostname localhost --network "$network" --volume "$trial/certificate:/certificate:ro" --volume "$work/site:/site" \
  --volume "$root/scripts/try:/scripts:ro" localhost/playdqmj1-packages-web \
  python3 -B /scripts/serve.py /site /certificate/site.crt /certificate/site.key > /dev/null
failed=()
for try in "${tries[@]}"; do
  if [ ! -d "$trial/sites/$try" ] && [[ " stranger revoked revoked-spare expired unsigned-package " == *" $try "* ]]; then
    continue
  fi
  if podman run --rm --name "$name-$try" --platform "$platform" --network "container:$name" --volume "$trial:/trial:ro" --volume "$work/site:/site" \
    --volume "$root/scripts/try:/scripts:ro" "$image" bash /scripts/system.sh "$channel" /trial /site "$try" > "$work/$try" 2>&1; then
    echo "$system $architecture $try: OK"
  else
    failed+=("$try")
    sed "s/^/$system $try | /" "$work/$try"
  fi
done
[ "${#failed[@]}" -eq 0 ] || { echo "ERROR: $system $architecture fails ${failed[*]}" >&2 && exit 1; }
