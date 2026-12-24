#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 4 ]; then
  echo "usage: indexes.sh <public key> <releases.json> <tree> <seconds>" >&2
  exit 2
fi
# shellcheck source=scripts/sign/key.sh
. "$(dirname "${BASH_SOURCE[0]}")/key.sh"
open_key "$1"
tree=$3
now=$4
newest=$(jq '.[0].published' "$2")

suite=$tree/debian/dists/stable
sign "$now" --output "$suite/InRelease" --clearsign "$suite/Release"
sign "$now" --armor --output "$suite/Release.gpg" --detach-sign "$suite/Release"
for architecture in x86_64 aarch64; do
  index=$tree/rpm/$architecture/repodata/repomd.xml
  sign "$newest" --armor --output "$index.asc" --detach-sign "$index"
  for database in db files; do
    index=$tree/arch/$architecture/playdqmj1.$database
    sign "$newest" --output "$index.sig" --detach-sign "$index"
  done
  while read -r version published; do
    package=$tree/arch/$architecture/playdqmj1-$version-1-$architecture.pkg.tar.zst
    sign "$published" --output "$package.sig" --detach-sign "$package"
  done < <(jq --raw-output '.[] | "\(.version) \(.published)"' "$2")
done
