#!/usr/bin/env bash
set -euo pipefail

channel=$1
trial=$2
site=$3
try=$4
export LC_ALL=C.UTF-8 TERM=dumb
readonly MOST_SECONDS=${MOST_SECONDS:-480}
latest=$(sed -n 1p "$trial/versions")
previous=$(sed -n 2p "$trial/versions")

fail() {
  echo "ERROR: $1" >&2
  exit 1
}

serve() {
  sleep 2
  find "$site" -mindepth 1 -delete
  cp -r "$trial/sites/$1/." "$site/"
}

converse() {
  local heard='' piece answers
  rm -f /tmp/answers
  mkfifo /tmp/answers
  exec {answers}<> /tmp/answers
  while IFS= read -r -N 1 piece; do
    printf '%s' "$piece"
    heard=$heard$piece
    [ "${#heard}" -le 30 ] || heard=${heard:1}
    case $heard in
      *"[r/t/a/?] (r): ") echo a >&"$answers" ;;
      *"[y/N]: ") echo y >&"$answers" ;;
      *"] ("?*"): ") echo >&"$answers" ;;
    esac
  done < <(timeout --kill-after=10 "$MOST_SECONDS" script --quiet --return --echo never --command "$1" /dev/null < /tmp/answers && echo 0 > /tmp/status || echo "$?" > /tmp/status)
  exec {answers}>&-
  return "$(cat /tmp/status)"
}

answer() {
  case $channel in
    dnf | zypper) converse "$1" ;;
    *) yes 2> /dev/null | timeout --kill-after=10 "$MOST_SECONDS" bash -euc "$1" ;;
  esac
}

follow() {
  local command status
  while read -r command <&3; do
    echo "+ $command"
    status=0
    (set +o pipefail && answer "$command") || status=$?
    if [ "$status" -eq 124 ] || [ "$status" -eq 137 ]; then
      echo "ERROR: stopped after $MOST_SECONDS seconds, waiting for a mirror or for an answer that this trial does not give: $command" >&2
    fi
    [ "$status" -eq 0 ] || return 1
  done 3< "$trial/commands/$channel/$1"
}

installed() {
  hash -r
  [ -x /usr/bin/playdqmj1 ] && [[ "$(playdqmj1 --version)" == "playdqmj1 $1"* ]]
}

reach() {
  if ! follow "$1" || ! installed "$2"; then
    fail "$3"
  fi
}

require_nothing_left() {
  local left
  left=$(find / -xdev \( -path /proc -o -path /sys -o -path "$trial" -o -path "$site" -o -path /var/cache -o -path /var/log \) -prune -o -name '*dqmj1*' -print)
  [ -z "$left" ] || fail "the removal leaves $left"
  case $channel in
    dnf | zypper) ! rpm -qa --queryformat '%{PACKAGER} %{SUMMARY}\n' 'gpg-pubkey*' | grep PlayDQMJ1 || fail "the removal leaves the key" ;;
    pacman) ! pacman-key --list-keys PlayDQMJ1 > /dev/null 2>&1 || fail "the removal leaves the key" ;;
  esac
}

live() {
  local from=$latest
  if [ -d "$trial/sites/old" ]; then
    from=$previous
    serve old
  else
    serve new
  fi
  reach install "$from" "$from is not installed"
  if [ "$from" != "$latest" ]; then
    serve new
    reach update "$latest" "$latest does not replace $from"
  fi
  if [ -d "$trial/sites/spare" ]; then
    serve spare
    reach update "$latest" "the spare subkey is not accepted by a machine that knows the key"
  fi
  if [ -f "$trial/commands/$channel/rollback" ]; then
    reach rollback "$previous" "$previous does not come back"
  fi
  follow remove || fail "the removal fails"
  ! installed "" || fail "the client is not removed"
  require_nothing_left
}

alter() {
  local index
  case $1 in
    altered-index)
      sed -i 's/^Label: .*/Label: Other/' "$site"/debian/dists/stable/{InRelease,Release}
      sed -i 's/<revision>/<revision>9/' "$site"/rpm/*/repodata/repomd.xml
      for index in "$site"/arch/*/playdqmj1.db; do cp "${index%.db}.files" "$index"; done
      ;;
    unsigned-index) rm "$site"/debian/dists/stable/{InRelease,Release.gpg} "$site"/rpm/*/repodata/repomd.xml.asc "$site"/arch/*/playdqmj1.db.sig ;;
    altered-package)
      while read -r index; do
        printf X | dd of="$index" bs=1 seek="$(($(stat --format %s "$index") / 2))" conv=notrunc status=none
      done < <(packages)
      ;;
    missing-package) packages | while read -r index; do rm "$index"; done ;;
    unsigned-package) rm -f "$site"/arch/*/*.pkg.tar.zst.sig ;;
  esac
}

packages() {
  find "$site/debian/pool" "$site/rpm" "$site/arch" -type f -name "*$latest-1*" ! -name '*.sig'
}

refuse() {
  local output expected
  expected=$(sed -n "s/^$channel $try //p" "$(dirname "$0")/refusals.txt")
  [ -n "$expected" ] || fail "no message is known for $channel $try"
  if [ -d "$trial/sites/$try" ]; then serve "$try"; else serve new; fi
  alter "$try"
  if output=$(follow install 2>&1) && [ "$expected" != installed ]; then
    fail "$output"
  elif [ "$expected" = installed ]; then
    installed "$latest" || fail "not installed: $output"
  elif installed "" || ! grep -qE "$expected" <<< "$output"; then
    fail "installed, or refused for another reason: $output"
  fi
}

grep -q packages.dqmj1.wiki /etc/hosts || echo "127.0.0.1 packages.dqmj1.wiki" >> /etc/hosts
case $try in
  life) live ;;
  revoked-spare)
    serve revoked-spare
    reach install "$latest" "the spare subkey is not accepted under a key whose first subkey is revoked"
    ;;
  *) refuse ;;
esac
echo "$channel $try: OK"
