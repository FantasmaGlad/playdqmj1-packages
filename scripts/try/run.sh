#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "usage: run.sh <trial> <system> [<try>...]" >&2
  exit 2
fi
readonly OUTAGE=75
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
image=playdqmj1-packages-$target:$system-$architecture
name=packages-try-$system-$architecture-$$
work=$(mktemp -d)
mkdir "$work/context" "$work/site"
trap 'podman rm --force --depend --time 0 "$name" > /dev/null; rm -rf "${work:?}"' EXIT

cp "$trial/certificate/authority.crt" "$trial"/sites/new/debian/pool/main/p/playdqmj1/*.deb "$trial/sites/new/rpm/$architecture"/*.rpm \
  "$trial/sites/new/arch/$architecture"/*.pkg.tar.zst "$work/context/"
"$root/scripts/try/build-image.sh" "$image" --platform "$platform" --build-arg "SYSTEM=$system" --target "$target" \
  --file "$root/containers/try.Containerfile" "$work/context"

"$root/scripts/try/images.sh" web
podman run --detach --rm --name "$name" --hostname localhost --network "$network" --volume "$trial/certificate:/certificate:ro" --volume "$work/site:/site" \
  --volume "$root/scripts/try:/scripts:ro" localhost/playdqmj1-packages-web \
  python3 -B /scripts/serve.py /site /certificate/site.crt /certificate/site.key > /dev/null
failed=()
outages=0
for try in "${tries[@]}"; do
  if [ ! -d "$trial/sites/$try" ] && [[ " stranger revoked revoked-spare expired unsigned-package " == *" $try "* ]]; then
    continue
  fi
  status=0
  command=(podman run --rm --name "$name-$try" --platform "$platform" --network "container:$name" --volume "$trial:/trial:ro" --volume "$work/site:/site"
    --volume "$root/scripts/try:/scripts:ro" "localhost/$image" bash /scripts/system.sh "$channel" /trial /site "$try")
  if [ -n "${ONLINE:-}" ]; then
    "$root/scripts/try/retry.sh" "$work/log" "$system $try" "${command[@]}" > "$work/$try" 2>&1 || status=$?
  else
    "${command[@]}" > "$work/$try" 2>&1 || status=$?
  fi
  if [ "$status" -eq 0 ]; then
    echo "$system $architecture $try: OK"
    continue
  fi
  failed+=("$try")
  [ "$status" -ne "$OUTAGE" ] || outages=$((outages + 1))
  sed "s/^/$system $try | /" "$work/$try"
done
if [ "${#failed[@]}" -gt 0 ] && [ "$outages" -eq "${#failed[@]}" ]; then
  echo "ERROR: $system $architecture: a mirror of the distribution does not answer, nothing is known of ${failed[*]}" >&2
  exit "$OUTAGE"
fi
[ "${#failed[@]}" -eq 0 ] || { echo "ERROR: $system $architecture fails ${failed[*]}" >&2 && exit 1; }
