import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { PACKAGES } from "../src/release/files.ts";

const GH = `#!/usr/bin/env bash
set -euo pipefail
[ "$1 $2 $4" = "api --paginate --jq" ] && [ "$3" = "repos/FantasmaGlad/playdqmj1-client/releases?per_page=100" ]
jq --compact-output "$5" "$WORK/releases"
`;
const CURL = `#!/usr/bin/env bash
set -euo pipefail
case " $* " in *" --proto =https "*) ;; *) exit 2 ;; esac
case " $* " in *" --max-filesize 65536 "*) ;; *) exit 2 ;; esac
case " $* " in *" --max-time 30 "*) ;; *) exit 2 ;; esac
while [ "$#" -gt 0 ]; do
  case $1 in
    -o) out=$2; shift ;;
    https://packages.dqmj1.wiki/debian/dists/stable/*) file=$WORK/served/\${1##*/} ;;
  esac
  shift
done
[ ! -e "$file.down" ] || exit 7
if [ -f "$file" ]; then cp "$file" "$out" && printf 200; else : > "$out" && printf "$(cat "$WORK/absent")"; fi
`;
const date = (days: number): string => new Date(Date.now() + days * 86_400_000).toUTCString().replace("GMT", "UTC");
const index = (days: number): string => `Date: ${date(days - 45)}\nValid-Until: ${date(days)}\n`;

function decide(t: TestContext, files: Record<string, string>, env: Record<string, string> = {}, ...parameters: string[]) {
  const work = mkdtempSync(join(tmpdir(), "decide-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  mkdirSync(join(work, "served"));
  for (const [name, content] of Object.entries({ gh: GH, curl: CURL, absent: "404", ...files })) writeFileSync(join(work, name), content);
  for (const command of ["gh", "curl"]) chmodSync(join(work, command), 0o755);
  const result = spawnSync("bash", [".github/scripts/decide.sh", ...parameters], {
    env: { ...process.env, PATH: `${work}:${process.env["PATH"]}`, WORK: work, GITHUB_OUTPUT: join(work, "output"), EVENT: "schedule", REQUESTED: "", ...env },
    encoding: "utf8",
  });
  return { ...result, output: result.status === 0 ? readFileSync(join(work, "output"), "utf8") : "" };
}

const assets = PACKAGES.map(({ released }) => ({ name: released }));
const release = (tag: string, change: object = {}) => ({ tag_name: tag, published_at: "2026-12-23T19:17:47Z", draft: false, prerelease: false, assets, ...change });
const releases = (...list: object[]): { releases: string } => ({ releases: JSON.stringify(list) });
const SERVED = { ...releases(release("v0.1.1")), "served/InRelease": index(44), "served/Packages": "Version: 0.1.1-1\n" };
const AHEAD = { "served/Packages": "Version: 0.2.0-1\n" };

test("the script says nothing is to publish when the served index is fresh", (t) => {
  const { status, output, stderr } = decide(t, SERVED);
  assert.equal(status, 0, stderr);
  assert.match(output, /^publish=false\nrenewal=true\nnow=\d{10}\nreleases=\[\{"version":"0\.1\.1","published":1798053467,"files":\["playdqmj1_amd64\.deb",.+\]\}\]\n$/);
});

test("a draft and a prerelease are never read", (t) => {
  const list = releases(release("v0.3.0", { draft: true }), release("v0.2.0", { prerelease: true }), release("v0.1.1"));
  assert.match(decide(t, { ...SERVED, ...list }).output, /^publish=false\nrenewal=true\nnow=\d+\nreleases=\[\{"version":"0\.1\.1",/);
});

test("a site without an index is a new one", (t) => {
  assert.match(decide(t, releases(release("v0.1.1"))).output, /^publish=true\n/);
});

test("a trial reads nothing from the site", (t) => {
  const { output, stderr } = decide(t, { ...SERVED, ...AHEAD, "served/InRelease.down": "" }, {}, "--new-site");
  assert.match(output, /^publish=true\n/);
  assert.doesNotMatch(stderr, /warning/);
});

test("an index without readable dates is replaced, with a warning", (t) => {
  for (const change of [{ "served/InRelease": "<html>" }, { "served/InRelease.down": "" }]) {
    const { output, stderr } = decide(t, { ...SERVED, ...change });
    assert.match(output, /^publish=true\n/);
    assert.match(stderr, /::warning title=/);
  }
});

test("an older version never comes back by itself, whichever file fails", (t) => {
  const failures = [{}, { "served/InRelease.down": "" }, { "served/InRelease": "<html>" }, { "served/Packages.down": "" }, { "served/Packages": "<html>" }];
  for (const failure of failures) {
    const files = { ...SERVED, ...AHEAD, ...failure };
    for (const event of ["schedule", "push"]) assert.notEqual(decide(t, files, { EVENT: event }).status, 0, JSON.stringify(failure));
    assert.match(decide(t, files, { REQUESTED: "v0.1.1" }).output, /^publish=true\n/);
  }
});

test("an answer other than 404 is an outage, not a new site", (t) => {
  assert.notEqual(decide(t, { ...releases(release("v0.1.1")), absent: "503" }).status, 0);
});

test("a list of releases that cannot be read stops the script", (t) => {
  for (const list of ["", "[]", "{"]) assert.notEqual(decide(t, { ...SERVED, releases: list }).status, 0, list);
});
