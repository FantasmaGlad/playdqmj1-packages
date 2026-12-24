#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: certificate.sh <new directory>" >&2
  exit 2
fi
mkdir "$1"
exec 2> "$1/log"
openssl req -x509 -newkey ed25519 -noenc -keyout "$1/authority.key" -out "$1/authority.crt" -days 30 -subj "/CN=Trial authority"
openssl req -newkey ed25519 -noenc -keyout "$1/site.key" -out "$1/site.csr" -subj "/CN=packages.dqmj1.wiki"
openssl x509 -req -in "$1/site.csr" -CA "$1/authority.crt" -CAkey "$1/authority.key" -days 30 -out "$1/site.crt" \
  -extfile <(echo "subjectAltName=DNS:packages.dqmj1.wiki")
