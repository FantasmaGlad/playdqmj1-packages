FROM docker.io/library/debian:13@sha256:db311a288aef4e4e0a3c2c1de9a948150774c7a16ac449fc117c899faff8902c
RUN printf 'Acquire::http::Timeout "20";\nAcquire::Retries "3";\nAcquire::Check-Valid-Until "false";\n' > /etc/apt/apt.conf.d/90-retries \
  && cd /etc/apt/sources.list.d && cp debian.sources /debian.sources \
  && sed -i -E -e '/^URIs:/d' -e 's|^# (http://snapshot\.debian\.org/.+)$|URIs: \1|' debian.sources \
  && tools="createrepo-c dpkg-dev gnupg libarchive-tools makepkg pacman-package-manager rpm zstd" \
  && install="apt-get install --yes --no-install-recommends $tools" \
  && { { apt-get update --error-on=any && $install; } || { cp /debian.sources . && apt-get update --error-on=any && $install; }; }
