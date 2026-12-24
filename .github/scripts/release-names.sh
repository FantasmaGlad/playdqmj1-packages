#!/usr/bin/env bash

# shellcheck disable=SC2034
readonly REPOSITORY=FantasmaGlad/playdqmj1-client
# shellcheck disable=SC2034
readonly MOST_SUMS=65536 MOST_BYTES=67108864

fail() {
  echo "ERROR: ${tag?}: $1" >&2
  exit 1
}

check_names() {
  local number='(0|[1-9][0-9]{0,4})' subject
  [[ "$tag" =~ ^v$number\.$number\.$number$ ]] || fail "not a tag vX.Y.Z of numbers of one to five digits"
  for subject in "$@"; do
    [[ "$subject" =~ ^playdqmj1[A-Za-z0-9._-]*$ ]] || fail "$subject is not the name of a release file"
  done
}
