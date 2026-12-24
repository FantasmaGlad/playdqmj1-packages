#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: assemble.sh <pages> <signed tree> <new site>" >&2
  exit 2
fi
readonly MOST_MIB=800
unset CDPATH

names() {
  (cd "$1" && find . -type f -printf '%P\n' | sort)
}

twice=$(comm -12 <(names "$1") <(names "$2"))
if [ -n "$twice" ]; then
  echo "ERROR: both parts hold $twice" >&2
  exit 1
fi
if [ -n "$(find "$1" "$2" ! -type f ! -type d)" ]; then
  echo "ERROR: a link or a special file is in the site" >&2
  exit 1
fi
mkdir "$3"
cp -r "$1/." "$2/." "$3/"
size=$(du --summarize --apparent-size --block-size=1M "$3" | cut -f 1)
echo "$size MiB, $MOST_MIB at most"
[ "$size" -le "$MOST_MIB" ]
