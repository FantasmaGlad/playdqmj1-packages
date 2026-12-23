import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { PACKAGES } from "../src/release/files.ts";

const GH = '#!/usr/bin/env bash\n[ -f "$WORK/releases" ] && cat "$WORK/releases"\n';
const CURL = `#!/usr/bin/env bash
while [ "$#" -gt 0 ]; do
  case $1 in
    -o) out=$2; shift ;;
    https://packages.dqmj1.wiki/debian/dists/stable/*) file=\${1##*/} ;;
  esac
  shift
done
[ -f "$WORK/served/$file" ] && cp "$WORK/served/$file" "$out"
`;
const date = (days: number): string => new Date(Date.now() + days * 86_400_000).toUTCString().replace("GMT", "UTC");
const index = (days: number): string => `Date: ${date(0)}\nValid-Until: ${date(days)}\n`;

function decide(t: TestContext, files: Record<string, string>, env: Record<string, string> = {}) {
  const work = mkdtempSync(join(tmpdir(), "decide-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  mkdirSync(join(work, "served"));
  for (const [name, content] of Object.entries({ gh: GH, curl: CURL, ...files })) writeFileSync(join(work, name), content);
  for (const command of ["gh", "curl"]) chmodSync(join(work, command), 0o755);
  const result = spawnSync("bash", [".github/scripts/decide.sh"], {
    env: { ...process.env, PATH: `${work}:${process.env["PATH"]}`, WORK: work, GITHUB_OUTPUT: join(work, "output"), EVENT: "schedule", REQUESTED: "", ...env },
    encoding: "utf8",
  });
  return { ...result, output: result.status === 0 ? readFileSync(join(work, "output"), "utf8") : "" };
}

const RELEASE = { tag: "v0.1.1", published: "2026-12-23T19:17:47Z", files: PACKAGES.map(({ released }) => released) };
const RELEASES = `${JSON.stringify(RELEASE)}\n`;
const SERVED = { releases: RELEASES, "served/InRelease": index(44.5), "served/Packages": "Version: 0.1.1-1\n" };

test("the script says nothing is to publish when the served index is fresh", (t) => {
  const { status, output, stderr } = decide(t, SERVED);
  assert.equal(status, 0, stderr);
  assert.match(output, /^publish=false\nnow=\d{10}\nreleases=\[\{"version":"0\.1\.1","published":1798053467,"files":\["playdqmj1_amd64\.deb",.+\]\}\]\n$/);
});

test("an index that cannot be read is replaced, with a warning", (t) => {
  for (const files of [{ releases: RELEASES }, { ...SERVED, "served/InRelease": "<html>" }, { ...SERVED, "served/Packages": "" }]) {
    const { output, stderr } = decide(t, files);
    assert.match(output, /^publish=true\n/);
    assert.match(stderr, /::warning title=Served index::/);
  }
});

test("a list of releases that cannot be read stops the script", (t) => {
  assert.notEqual(decide(t, { "served/InRelease": index(44) }).status, 0);
  assert.notEqual(decide(t, { ...SERVED, releases: "" }).status, 0);
  assert.notEqual(decide(t, { ...SERVED, "served/Packages": "Version: 0.2.0-1\n" }).status, 0);
});

test("the version asked for by hand is passed on", (t) => {
  const { output } = decide(t, { ...SERVED, "served/Packages": "Version: 0.2.0-1\n" }, { REQUESTED: "v0.1.1" });
  assert.match(output, /^publish=true\n/);
});
