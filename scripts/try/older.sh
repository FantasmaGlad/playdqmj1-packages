#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: older.sh <directory of a release> <version> <new directory>" >&2
  exit 2
fi
release=$1
version=$2
mkdir "$3"
older=$(cd "$3" && pwd)
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT
printf '#!/bin/sh\necho "playdqmj1 %s"\n' "$version" > "$work/playdqmj1"

debian_package() {
  local stage=$work/debian-$1
  install -D --mode 0755 "$work/playdqmj1" "$stage/usr/bin/playdqmj1"
  mkdir "$stage/DEBIAN"
  dpkg-deb --field "$release/playdqmj1_$1.deb" | sed "s/^Version: .*/Version: $version-1/" > "$stage/DEBIAN/control"
  dpkg-deb --root-owner-group --build "$stage" "$older/playdqmj1_$1.deb" > /dev/null
}

rpm_package() {
  cat > "$work/playdqmj1.spec" <<SPEC
Name: playdqmj1
Version: $version
Release: 1
Summary: Trial of an older version
License: MIT
%description
Trial of an older version.
%install
install -D --mode 0755 $work/playdqmj1 %{buildroot}/usr/bin/playdqmj1
%files
/usr/bin/playdqmj1
SPEC
  rpmbuild --quiet -bb --target "$1-linux" --define "_topdir $work/rpm" --define "__os_install_post %{nil}" "$work/playdqmj1.spec"
  cp "$work/rpm/RPMS/$1/playdqmj1-$version-1.$1.rpm" "$older/playdqmj1.$1.rpm"
}

pacman_package() {
  local stage=$work/arch-$1
  install -D --mode 0755 "$work/playdqmj1" "$stage/usr/bin/playdqmj1"
  tar --extract --file "$release/playdqmj1-$1.pkg.tar.zst" --directory "$stage" .PKGINFO
  sed -i "s/^pkgver = .*/pkgver = $version-1/" "$stage/.PKGINFO"
  tar --create --zstd --owner=0 --group=0 --file "$older/playdqmj1-$1.pkg.tar.zst" --directory "$stage" .PKGINFO usr
}

for architecture in amd64 arm64; do debian_package "$architecture"; done
for architecture in x86_64 aarch64; do
  rpm_package "$architecture"
  pacman_package "$architecture"
done
