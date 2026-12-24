import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";

const OUTAGES = [
  "Error: Requesting bearer token: 403 (Forbidden)",
  "error: failed retrieving file 'libxi.pkg.tar.zst' from archive.archlinux.org : Operation too slow. Less than 1 bytes/sec",
  ">>> Curl error (28): Timeout was reached for https://mirrors.fedoraproject.org/metalink",
  "E: Failed to fetch http://archive.ubuntu.com/ubuntu/pool/a.deb  503  Service Unavailable [IP: 1.2.3.4 80]",
  "Err:1 http://deb.debian.org/debian trixie InRelease\n  Temporary failure resolving 'deb.debian.org'",
  "Timeout exceeded when accessing 'https://download.opensuse.org/repodata/repomd.xml'",
];
const REFUSALS = [
  "error: playdqmj1: signature from \"PlayDQMJ1\" is invalid",
  "E: Failed to fetch https://packages.dqmj1.wiki/debian/a.deb  Hash Sum mismatch",
  "Curl error (28): Timeout was reached for https://packages.dqmj1.wiki/playdqmj1.repo",
  "E: Unable to locate package playdqmj1",
  "the removal leaves /etc/apt/sources.list.d/playdqmj1.sources",
  "stopped after 480 seconds, waiting for a mirror or for an answer that this trial does not give: sudo apt install playdqmj1",
];

function retry(t: TestContext, output: string, failures: number, script: readonly string[]) {
  const work = mkdtempSync(join(tmpdir(), "images-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  writeFileSync(join(work, "output"), `${output}\n`);
  writeFileSync(join(work, "podman"), `#!/usr/bin/env bash
echo "$CONTAINERS_REGISTRIES_CONF $*" >> "$WORK/calls"
[ "$(wc -l < "$WORK/calls")" -gt ${failures} ] || { cat "$WORK/output" >&2 && exit 125; }
`);
  chmodSync(join(work, "podman"), 0o755);
  const env = { ...process.env, PATH: `${work}:${process.env["PATH"]}`, WORK: work, PAUSES: "0 0 0" };
  const { status, stderr } = spawnSync("bash", script.map((part) => part.replace("LOG", join(work, "log"))), { env, encoding: "utf8" });
  return { status, stderr, calls: readFileSync(join(work, "calls"), "utf8").trimEnd().split("\n") };
}

const TRY = ["scripts/try/retry.sh", "LOG", "fedora-45 life", "podman", "run"];

test("a named outage is tried three times, then told as an outage", (t) => {
  for (const output of OUTAGES) {
    const { status, calls } = retry(t, output, 2, TRY);
    assert.deepEqual([status, calls.length], [0, 3], output);
    const late = retry(t, output, 9, TRY);
    assert.deepEqual([late.status, late.calls.length], [75, 3], output);
    assert.match(late.stderr, /ERROR: fedora-45 life: no mirror answers after every attempt \(.+\)/, output);
  }
});

test("a refusal, a difference or a failure of the site is never tried again", (t) => {
  for (const output of REFUSALS) {
    const { status, calls, stderr } = retry(t, output, 1, TRY);
    assert.deepEqual([status, calls.length], [1, 1], output);
    assert.match(stderr, /ERROR: fedora-45 life fails/, output);
  }
});

test("an image is built through the mirrors of registries", (t) => {
  const { calls } = retry(t, "", 0, ["scripts/try/build-image.sh", "one", "--file", "a"]);
  assert.match(calls[0] ?? "", /\/containers\/registries\.conf build .*--tag localhost\/one --file a$/);
});

test("every base image is named by its digest", () => {
  for (const name of ["tools", "runner", "web", "try"]) {
    const bases = [...readFileSync(`containers/${name}.Containerfile`, "utf8").matchAll(/^FROM (\S+)/gm)].map(([, base = ""]) => base);
    const outside = bases.filter((base) => base.includes("/"));
    assert.ok(outside.length > 0, name);
    for (const base of outside) assert.match(base, /^docker\.io\/(library|opensuse)\/[a-z]+:[\w.-]+@sha256:[0-9a-f]{64}$/);
  }
});
