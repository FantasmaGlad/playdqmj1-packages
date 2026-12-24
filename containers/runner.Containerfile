FROM docker.io/library/ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd
RUN apt-get -o Acquire::http::Timeout=20 -o Acquire::Retries=5 update \
  && apt-get -o Acquire::http::Timeout=20 -o Acquire::Retries=5 install --yes --no-install-recommends gnupg jq rpm
