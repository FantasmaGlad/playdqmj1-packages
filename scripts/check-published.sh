#!/usr/bin/env bash
set -euo pipefail
unset CDPATH
readonly SITE=https://packages.dqmj1.wiki
readonly SECURITY=https://security.dqmj1.wiki
readonly HEADERS=("strict-transport-security: max-age=[0-9]{7}" "x-content-type-options: nosniff" "content-security-policy: default-src 'none';.* frame-ancestors 'none'")
least_days=${1:-30}
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
key=$root/public/playdqmj1.asc
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT
failures=0

fail() {
  echo "FAILED $1" >&2
  failures=$((failures + 1))
}

matches() {
  local url=$1 file=$2
  shift 2
  curl --silent --show-error --proto '=https' --retry 3 --max-time 30 "$@" "$url" -o "$work/file" && cmp "$work/file" "$file" >&2
}

compare() {
  if matches "$1" "$2" --fail --dump-header "$work/headers"; then
    echo "$1 matches"
  else
    fail "$1 is not the file of the repository"
    return 1
  fi
}

check_pages() {
  local file address header answer
  while read -r file; do
    address="$SITE/${file%index.html}"
    compare "$address" "$work/pages/$file" || continue
    for header in "${HEADERS[@]}"; do
      grep --quiet --ignore-case --extended-regexp "^$header" "$work/headers" || fail "$address has no header $header"
    done
  done < <(cd "$work/pages" && find . -type f ! -name CNAME ! -name .nojekyll ! -name 404.html -printf '%P\n' | sort)
  compare "$SECURITY/.well-known/security.txt" "$root/public/.well-known/security.txt" || true
  if answer=$(matches "$SITE/absent" "$work/pages/404.html" --write-out '%{http_code}') && [ "$answer" = 404 ]; then
    echo "an absent address answers 404 with the page of the repository"
  else
    fail "an absent address answers ${answer:-nothing}"
  fi
}

"$root/scripts/served-files.sh" "$SITE" "$work/tree"
RELEASES=$(jq --compact-output . "$work/tree/releases.json") "$root/.github/scripts/admit-versions.sh" "$work/admitted"
node "$root/src/repository/build.ts" "$work/admitted" "$key" "$work/expected"
for file in playdqmj1.sources playdqmj1.repo; do
  cmp "$work/tree/$file" "$work/expected/$file" || fail "$SITE/$file is not the file of the repository"
done
node "$root/src/repository/compare.ts" "$work/admitted" "$work/tree" || fail "a package is not the released one"
"$root/scripts/check-repositories.sh" "$key" "$work/tree" "$least_days" || fail "a repository is not the signed one"
node "$root/src/site/build.ts" "$key" "$work/tree/releases.json" "$work/pages"
check_pages
[ "$failures" -eq 0 ] || { echo "$failures failures" >&2 && exit 1; }
