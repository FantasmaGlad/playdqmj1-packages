FROM docker.io/library/ubuntu:24.04@sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09
RUN apt-get -o Acquire::http::Timeout=20 -o Acquire::Retries=5 update --error-on=any \
  && apt-get -o Acquire::http::Timeout=20 -o Acquire::Retries=5 install --yes --no-install-recommends gnupg jq rpm
