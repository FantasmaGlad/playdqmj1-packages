#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: check-repositories.sh <public key> <served tree> <days left before the end>" >&2
  exit 2
fi
unset CDPATH
export LC_ALL=C
tree=$(cd "$2" && pwd)
least_days=$3
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT
gpg --homedir "$work" --batch --quiet --dearmor --output "$work/key.gpg" "$1"
failures=0

fail() {
  echo "FAILED $1" >&2
  failures=$((failures + 1))
}

signed() {
  local status file=${*: -1}
  if status=$(gpgv --homedir "$work" --status-fd 1 --keyring "$work/key.gpg" "$@" 2> "$work/log") && grep -q '^\[GNUPG:\] GOODSIG ' <<< "$status"; then
    return 0
  fi
  fail "${file#"$tree/"} is not signed by the published key"
  return 1
}

digest() {
  sha256sum < "$1" | cut -d ' ' -f 1
}

listed() {
  if ! grep -qF "$(digest "$tree/$1")" <<< "$2"; then
    fail "$1 is not the file of its index"
  fi
}

check_apt() {
  local suite=debian/dists/stable index list file architecture package until days
  signed --output "$work/release" "$tree/$suite/InRelease" || return 0
  index=$(cat "$work/release")
  signed "$tree/$suite/Release.gpg" "$tree/$suite/Release" || true
  cmp --silent "$tree/$suite/Release" "$work/release" || fail "$suite/Release is not the content of InRelease"
  until=$(sed -n 's/^Valid-Until: //p' <<< "$index")
  days=$((($(date --date "$until" +%s) - $(date +%s)) / 86400))
  echo "APT index: $days days left"
  [ "$days" -ge "$least_days" ] || fail "the APT index has less than $least_days days left"
  for architecture in amd64 arm64; do
    list=$suite/main/binary-$architecture/Packages
    for file in "$list" "$list.gz"; do
      listed "$file" "$index"
      cmp --silent "$tree/$file" "$tree/${list%/*}/by-hash/SHA256/$(digest "$tree/$file")" || fail "$file has no copy under its digest"
    done
    for package in "$tree"/debian/pool/main/p/playdqmj1/*_"$architecture".deb; do listed "${package#"$tree/"}" "$(cat "$tree/$list")"; done
  done
}

check_rpm() {
  local folder=rpm/$1 index primary package
  signed "$tree/$folder/repodata/repomd.xml.asc" "$tree/$folder/repodata/repomd.xml" || return 0
  index=$(cat "$tree/$folder/repodata/repomd.xml")
  primary=$(grep -oE 'repodata/[0-9a-f]{64}-primary\.xml\.gz' <<< "$index")
  listed "$folder/$primary" "$index"
  for package in "$tree/$folder"/*.rpm; do listed "${package#"$tree/"}" "$(zcat "$tree/$folder/$primary")"; done
}

check_pacman() {
  local folder=$tree/arch/$1 file
  for file in "$folder"/playdqmj1.{db,files} "$folder"/*.pkg.tar.zst; do signed "$file.sig" "$file" || true; done
}

check_apt
for architecture in x86_64 aarch64; do
  check_rpm "$architecture"
  check_pacman "$architecture"
done
[ "$failures" -eq 0 ] || { echo "$failures failures" >&2 && exit 1; }
echo "every index is signed by the published key and every package is the one of its index"
