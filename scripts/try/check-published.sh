#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: check-published.sh <admitted releases>" >&2
  exit 2
fi
unset CDPATH
export LC_ALL=C
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT
SERVED=$work/served
site=$SERVED/packages.dqmj1.wiki
export SERVED
failures=0

create_site() {
  "$root/scripts/try/keys.sh" "$work/keys"
  mkdir -p "$work/copy" "$work/bin" "$SERVED/security.dqmj1.wiki/.well-known"
  (cd "$root" && git ls-files -z | xargs -0 cp --parents --target-directory "$work/copy")
  cp "$work/keys/trusted.asc" "$work/copy/public/playdqmj1.asc"
  "$root/scripts/try/site.sh" "$1" "$work/keys/trusted.asc" "$work/keys/trusted-1.key" "$(date +%s)" "$work/tree"
  node "$work/copy/src/site/build.ts" "$work/keys/trusted.asc" "$work/tree/releases.json" "$work/pages"
  "$root/scripts/assemble.sh" "$work/pages" "$work/tree" "$work/site"
  cp "$root/public/.well-known/security.txt" "$SERVED/security.dqmj1.wiki/.well-known/"
  printf '%s\n' "strict-transport-security: max-age=31536000" "x-content-type-options: nosniff" \
    "content-security-policy: default-src 'none'; img-src 'self'; frame-ancestors 'none'" > "$SERVED/headers"
  cat > "$work/bin/curl" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
status=200 headers='' format='' strict=''
while [ "$#" -gt 0 ]; do
  case $1 in
    -o) out=$2; shift ;;
    --dump-header) headers=$2; shift ;;
    --write-out) format=$2; shift ;;
    --fail) strict=1 ;;
    https://*) url=$1 ;;
  esac
  shift
done
file=$SERVED/${url#https://}
[ "${file%/}" = "$file" ] || file=${file}index.html
if [ ! -f "$file" ]; then
  status=404
  [ -z "$strict" ] || exit 22
  file=$SERVED/packages.dqmj1.wiki/404.html
fi
cp "$file" "$out"
[ -z "$headers" ] || cp "$SERVED/headers" "$headers"
[ -z "$format" ] || printf '%s' "$status"
STUB
  chmod +x "$work/bin/curl"
}

check() {
  local name=$1 expected=$2 output status=0
  local wanted=(1 "$expected")
  [ -n "$expected" ] || wanted=(0 "every index is signed")
  output=$(PATH="$work/bin:$PATH" "$work/copy/scripts/check-published.sh" 30 2>&1) || status=$?
  if [ "$status" -eq "${wanted[0]}" ] && [[ "$output" == *"${wanted[1]}"* ]]; then
    echo "OK: $name"
  else
    echo "FAILED: $name: $output"
    failures=$((failures + 1))
  fi
}

serve() {
  rm -rf "$site"
  cp -r "$work/site" "$site"
}

refuse_altered_admission() {
  cp -r "$1" "$work/admitted"
  "$root/.github/scripts/admit-versions.sh" "$work/admitted" > /dev/null
  echo >> "$(find "$work/admitted" -name '*.aarch64.rpm' | head -n 1)"
  if "$root/.github/scripts/admit-versions.sh" "$work/admitted" 2> "$work/log" || ! grep -q "does not match its checksum" "$work/log"; then
    echo "FAILED: the second admission accepts an altered package" >&2
    return 1
  fi
  echo "OK: the second admission refuses an altered package"
}

refuse_altered_admission "$1"
create_site "$1"
serve && check "the published site" ""
echo >> "$site/fr/index.html"
check "an altered page" "FAILED https://packages.dqmj1.wiki/fr/ is not the file of the repository"
serve && echo >> "$(find "$site/debian/pool" -name '*_arm64.deb' | head -n 1)"
check "an altered package" "differs from the released file"
serve && cp "$work/keys/stranger.asc" "$site/playdqmj1.asc"
check "another key" "FAILED https://packages.dqmj1.wiki/playdqmj1.asc is not the file of the repository"
serve && sed -i /frame-ancestors/d "$SERVED/headers"
check "a page without its policy" "has no header content-security-policy"
[ "$failures" -eq 0 ]
