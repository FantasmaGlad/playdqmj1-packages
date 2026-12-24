#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: trial.sh <admitted releases> <new trial>" >&2
  exit 2
fi
readonly OLDER=0.0.1
export LC_ALL=C
readonly DAY=86400
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
admitted=$(realpath "$1")
mkdir "$2" "$2/sites"
trial=$(realpath "$2")
work=$(mktemp -d)
trap 'rm -rf "${work:?}"' EXIT
now=$(date +%s)
latest=$(jq --raw-output '.[0].version' "$admitted/releases.json")

in_image() {
  local image=$1
  shift
  podman run --rm --name "packages-trial-$$" --network none --volume "$root:/repository:ro" --volume "$work:/work" --volume "$trial:/trial" \
    "localhost/playdqmj1-packages-$image" "$@"
}

admit_older() {
  mkdir -p "$work/new" "$work/old"
  cp -r "$admitted/$latest" "$work/new/$latest"
  in_image tools /repository/scripts/try/older.sh "/work/new/$latest" "$OLDER" "/work/old/$OLDER"
  cp -r "$work/old/$OLDER" "$work/new/$OLDER"
  jq --arg version "$OLDER" '[.[0], (.[0] | .version = $version | .published -= 86400)]' "$admitted/releases.json" > "$work/new/releases.json"
  jq '.[1:]' "$work/new/releases.json" > "$work/old/releases.json"
}

site() {
  "$root/scripts/try/site.sh" "$work/$2" "$work/keys/$3.asc" "$work/keys/$4.key" "$5" "$1"
  cp "$work/keys/$3.asc" "$1/playdqmj1.asc"
}

require_released_content() {
  local file output
  for file in "rpm/x86_64/playdqmj1-$latest-1.x86_64.rpm" "debian/pool/main/p/playdqmj1/playdqmj1_$latest-1_arm64.deb" "arch/aarch64/playdqmj1-$OLDER-1-aarch64.pkg.tar.zst"; do
    cp -r "$trial/sites/new" "$work/altered"
    echo >> "$work/altered/$file"
    if output=$(node "$root/src/repository/index.ts" "$work/new" "$work/altered" "$now" 2>&1) || [[ "$output" != *"$file differs from the released file"* ]]; then
      echo "ERROR: an altered $file is indexed" >&2
      return 1
    fi
    rm -r "$work/altered"
  done
  echo "a package that is not the released one is not indexed"
}

require_refusal() {
  local output
  if output=$("$root/scripts/check-repositories.sh" "$work/keys/trusted.asc" "$1" 30 2>&1) || [[ "$output" != *"$2"* ]]; then
    echo "ERROR: the check does not answer '$2': $output" >&2
    return 1
  fi
}

require_checks() {
  local file suffix altered=$work/altered
  "$root/scripts/check-repositories.sh" "$work/keys/trusted.asc" "$trial/sites/new" 30
  require_refusal "$trial/sites/expired" "less than 30 days"
  require_refusal "$trial/sites/stranger" "not signed by the published key"
  cp -r "$trial/sites/new" "$altered"
  file=arch/x86_64/playdqmj1-$latest-1-x86_64.pkg.tar.zst
  for suffix in "" .sig; do cp "$altered/${file/$latest/$OLDER}$suffix" "$altered/$file$suffix"; done
  require_refusal "$altered" "FAILED $file is not the file of its index"
  rm -r "$altered"
  while read -r file; do
    cp -r "$trial/sites/new" "$altered"
    echo >> "$altered/$file"
    require_refusal "$altered" "FAILED $file"
    rm "$altered/$file"
    require_refusal "$altered" "FAILED $file"
    rm -r "$altered"
  done < <(cd "$trial/sites/new" && find debian/pool rpm/aarch64 arch/x86_64 debian/dists -type f \( -name '*.deb' -o -name '*.rpm' -o -name '*.xml' -o -name '*primary.xml.gz' -o -name '*.zst' -o -name '*.db' -o -name '*.files' -o -name 'Packages*' -o -name 'Release' \) -print)
  echo "the check of the served repositories refuses each altered or absent file"
}

unsigned_packages() {
  local tree=$trial/sites/unsigned-package architecture version
  cp -r "$trial/sites/new" "$tree"
  for architecture in x86_64 aarch64; do
    for version in "$latest" "$OLDER"; do
      cp "$work/new/$version/playdqmj1.$architecture.rpm" "$tree/rpm/$architecture/playdqmj1-$version-1.$architecture.rpm"
    done
  done
  UNSIGNED=1 site "$tree" new trusted trusted-1 "$now"
}

create_sites() {
  local running=() process failed='' deeper=$work/a/longer/path/than/the/first/one
  mkdir -p "$deeper"
  site "$trial/sites/old" old trusted trusted-1 "$now" & running+=("$!")
  site "$trial/sites/new" new trusted trusted-1 "$now" & running+=("$!")
  site "$deeper/again" new trusted trusted-1 "$now" & running+=("$!")
  site "$trial/sites/spare" new trusted trusted-2 "$now" & running+=("$!")
  site "$trial/sites/stranger" new stranger stranger-1 "$now" & running+=("$!")
  site "$trial/sites/revoked-spare" new revoked trusted-2 "$now" & running+=("$!")
  site "$work/renewed" new trusted trusted-1 "$((now + 8 * DAY))" & running+=("$!")
  site "$trial/sites/expired" new trusted trusted-1 "$((now - 46 * DAY))" & running+=("$!")
  for process in "${running[@]}"; do wait "$process" || failed=1; done
  [ -z "$failed" ] || { echo "ERROR: a site is not built" >&2 && return 1; }
  diff -r "$trial/sites/new" "$deeper/again" || { echo "ERROR: two builds differ" >&2 && return 1; }
  echo "two builds in two directories are the same, signatures included"
}

require_quiet_renewal() {
  local changed
  changed=$({ diff -rq "$trial/sites/new" "$work/renewed" || [ "$?" -eq 1 ]; } | sed -E 's|^Files .*/sites/new/(.*) and .* differ$|\1|' | sort | paste -sd ' ')
  [ "$changed" = "debian/dists/stable/InRelease debian/dists/stable/Release debian/dists/stable/Release.gpg" ] \
    || { echo "ERROR: another day changes $changed" >&2 && return 1; }
  echo "another day changes the APT release files only"
}

images=(tools web)
command -v rpmsign > /dev/null || images+=(runner)
"$root/scripts/try/images.sh" "${images[@]}"
"$root/scripts/try/keys.sh" "$work/keys"
in_image web /repository/scripts/try/certificate.sh /trial/certificate
admit_older
create_sites
require_quiet_renewal
require_released_content
require_checks
cp "$trial"/sites/new/playdqmj1.* "$trial/sites/stranger/"
cp -r "$trial/sites/new" "$trial/sites/revoked"
cp "$trial"/sites/revoked-spare/playdqmj1.* "$trial/sites/revoked/"
unsigned_packages
printf '%s\n' "$latest" "$OLDER" > "$trial/versions"
fingerprint=$(gpg --batch --show-keys --with-colons "$work/keys/trusted.asc" | awk -F: '$1 == "fpr" { print $10; exit }')
node "$root/src/channels/write-commands.ts" "$trial/commands" "$fingerprint" "$OLDER"
