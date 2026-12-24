ARG SYSTEM
FROM docker.io/library/debian:12@sha256:b67460dbc208490b4a9bc304fbf64bdbba683ac535343686e2fe5639eeffd9e6 AS debian-12
FROM docker.io/library/debian:13@sha256:db311a288aef4e4e0a3c2c1de9a948150774c7a16ac449fc117c899faff8902c AS debian-13
FROM docker.io/library/ubuntu:24.04@sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09 AS ubuntu-24.04
FROM docker.io/library/ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd AS ubuntu-26.04
FROM docker.io/library/fedora:45@sha256:a7d72ba2745b100a3351087472e5ee7b2450af7cf331e7673007e3817612839c AS fedora-45
FROM docker.io/library/almalinux:10@sha256:ccf217024b3d5e268cc208d1edb384a1edee6359370cf6ea1ecbc42254e57375 AS almalinux-10
FROM docker.io/opensuse/leap:16.0@sha256:4aabe81160354b70500ec91944ae99f8cbc6686a1846b58691e10995baeda9f8 AS leap-16
FROM docker.io/opensuse/tumbleweed:latest@sha256:9cdb4eee08cefedac105795d49f7f274fe75cb93b67fa95652571640469ed283 AS tumbleweed
FROM docker.io/library/archlinux:base-20261220.0.641360@sha256:ff915a70e9b20e35d4bd0b596df4d5955ad252c3df03b9fcc8f71890ea5ae334 AS arch

FROM ${SYSTEM} AS apt-online
COPY authority.crt /usr/local/share/ca-certificates/trial.crt
RUN printf 'Acquire::http::Timeout "20";\nAcquire::Retries "5";\n' > /etc/apt/apt.conf.d/90-retries \
  && apt-get update --error-on=any && apt-get install --yes --no-install-recommends ca-certificates sudo wget && update-ca-certificates \
  && echo 'debconf debconf/frontend select Noninteractive' | debconf-set-selections

FROM apt-online AS apt
COPY *.deb /packages/
RUN apt-get install --yes --no-install-recommends "$(ls -v /packages/*_"$(dpkg --print-architecture)".deb | tail -n 1)" \
  && apt-get remove --yes playdqmj1 \
  && rm -rf /packages /etc/apt/sources.list /etc/apt/sources.list.d/* /var/lib/apt/lists/*

FROM ${SYSTEM} AS dnf-online
COPY authority.crt /etc/pki/ca-trust/source/anchors/trial.crt
RUN update-ca-trust && dnf install --assumeyes --setopt=install_weak_deps=False findutils sudo /usr/bin/script

FROM dnf-online AS dnf
COPY *.rpm /packages/
RUN dnf install --assumeyes --setopt=install_weak_deps=False --nogpgcheck "$(ls -v /packages/*.rpm | tail -n 1)" \
  && rpm --erase playdqmj1 && rm -rf /packages \
  && rm -f /etc/yum.repos.d/*.repo /usr/share/dnf5/repos.d/*.repo

FROM ${SYSTEM} AS zypper-online
COPY authority.crt /etc/pki/trust/anchors/trial.crt
RUN update-ca-certificates && zypper --non-interactive install --no-recommends findutils sudo

FROM zypper-online AS zypper
COPY *.rpm /packages/
RUN zypper --non-interactive --no-gpg-checks install --no-recommends "$(ls -v /packages/*.rpm | tail -n 1)" \
  && rpm --erase playdqmj1 && rm -rf /packages && zypper --non-interactive modifyrepo --disable --all

FROM ${SYSTEM} AS pacman-online
COPY authority.crt /etc/ca-certificates/trust-source/anchors/trial.crt
RUN . /etc/os-release && day=${VERSION_ID%%.*} && year=${day%????} && rest=${day#????} \
  && printf 'Server = https://%s/$repo/os/$arch\n' "archive.archlinux.org/repos/$year/${rest%??}/${rest#??}" geo.mirror.pkgbuild.com \
    > /etc/pacman.d/mirrorlist \
  && update-ca-trust && pacman-key --init && pacman-key --populate archlinux && pacman --sync --refresh --noconfirm sudo

FROM pacman-online AS pacman
COPY *.pkg.tar.zst /packages/
RUN pacman --upgrade --noconfirm --noprogressbar "$(ls -v /packages/*.pkg.tar.zst | tail -n 1)" \
  && pacman --remove --noconfirm playdqmj1 && rm -rf /packages /var/lib/pacman/sync/* && sed -i '/^\[core\]/,$d' /etc/pacman.conf
