FROM docker.io/library/debian:13@sha256:db311a288aef4e4e0a3c2c1de9a948150774c7a16ac449fc117c899faff8902c
RUN sed -i -E -e '/^URIs:/d' -e 's|^# (http://snapshot\.debian\.org/.+)$|URIs: \1|' \
    /etc/apt/sources.list.d/debian.sources \
  && apt-get -o Acquire::Check-Valid-Until=false -o Acquire::Retries=5 update \
  && apt-get -o Acquire::Retries=5 install --yes --no-install-recommends \
    createrepo-c dpkg-dev gnupg libarchive-tools makepkg pacman-package-manager rpm zstd
