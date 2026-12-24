FROM docker.io/library/debian:13@sha256:db311a288aef4e4e0a3c2c1de9a948150774c7a16ac449fc117c899faff8902c
RUN apt-get -o Acquire::http::Timeout=20 -o Acquire::Retries=5 update --error-on=any \
  && apt-get -o Acquire::http::Timeout=20 -o Acquire::Retries=5 install --yes --no-install-recommends openssl python3
