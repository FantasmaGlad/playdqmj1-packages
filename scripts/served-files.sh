#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: served-files.sh <address of the site> <new directory>" >&2
  exit 2
fi
readonly SITE=$1 MOST_BYTES=67108864
mkdir "$2"

fetch() {
  mkdir -p "$(dirname "$tree/$1")"
  curl --fail --silent --show-error --proto '=https' --retry 3 --max-time 120 --max-filesize "$MOST_BYTES" "$SITE/$1" -o "$tree/$1"
}

tree=$2
for file in releases.json playdqmj1.sources playdqmj1.repo debian/dists/stable/{InRelease,Release,Release.gpg}; do fetch "$file"; done
versions=$(jq --raw-output '.[].version' "$tree/releases.json")
if grep -qvxE '([0-9]{1,5}\.){2}[0-9]{1,5}' <<< "$versions"; then
  echo "ERROR: releases.json lists something else than versions" >&2
  exit 1
fi
for architecture in amd64 arm64; do
  folder=debian/dists/stable/main/binary-$architecture
  for file in Packages Packages.gz; do
    fetch "$folder/$file"
    fetch "$folder/by-hash/SHA256/$(sha256sum < "$tree/$folder/$file" | cut -d ' ' -f 1)"
  done
  for version in $versions; do fetch "debian/pool/main/p/playdqmj1/playdqmj1_$version-1_$architecture.deb"; done
done
for architecture in x86_64 aarch64; do
  for file in repomd.xml repomd.xml.asc; do fetch "rpm/$architecture/repodata/$file"; done
  primary=$(grep -oE 'repodata/[0-9a-f]{64}-primary\.xml\.gz' "$tree/rpm/$architecture/repodata/repomd.xml")
  fetch "rpm/$architecture/$primary"
  for file in db db.sig files files.sig; do fetch "arch/$architecture/playdqmj1.$file"; done
  for version in $versions; do
    fetch "rpm/$architecture/playdqmj1-$version-1.$architecture.rpm"
    for file in "" .sig; do fetch "arch/$architecture/playdqmj1-$version-1-$architecture.pkg.tar.zst$file"; done
  done
done
