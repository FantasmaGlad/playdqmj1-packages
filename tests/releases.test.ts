import assert from "node:assert/strict";
import { test } from "node:test";
import { admittedFiles, PACKAGES, SCOOP_MANIFEST } from "../src/release/files.ts";
import { parsePolicy } from "../src/release/policy.ts";
import { keptReleases, type Listed, parseListed } from "../src/release/releases.ts";

const NAMES = PACKAGES.map(({ released }) => released);
const POLICY = { keep: 3, withdrawn: [], validDays: 45, renewDays: 38 };
const listed = (tag: string, files: readonly string[] = NAMES): Listed => ({ tag, published: "2026-12-23T19:17:47Z", files });

test("each package of a release has one address, with its version", () => {
  assert.deepEqual(PACKAGES.map(({ published }) => published("0.1.1")), [
    "debian/pool/main/p/playdqmj1/playdqmj1_0.1.1-1_amd64.deb",
    "rpm/x86_64/playdqmj1-0.1.1-1.x86_64.rpm",
    "arch/x86_64/playdqmj1-0.1.1-1-x86_64.pkg.tar.zst",
    "debian/pool/main/p/playdqmj1/playdqmj1_0.1.1-1_arm64.deb",
    "rpm/aarch64/playdqmj1-0.1.1-1.aarch64.rpm",
    "arch/aarch64/playdqmj1-0.1.1-1-aarch64.pkg.tar.zst",
  ]);
});

test("a release holds the six packages, and the Scoop manifest when it is attached", () => {
  assert.deepEqual(admittedFiles("0.1.1", [...NAMES, "SHA256SUMS"]), NAMES);
  assert.deepEqual(admittedFiles("0.1.2", [SCOOP_MANIFEST, ...NAMES]), [...NAMES, SCOOP_MANIFEST]);
  assert.throws(() => admittedFiles("0.1.1", NAMES.slice(1)), /0\.1\.1 has no playdqmj1_amd64\.deb$/);
});

test("the newest releases that are not withdrawn are kept", () => {
  const all = ["v0.2.0", "v0.10.0", "v0.1.1", "v0.3.0", "v0.10.1"].map((tag) => listed(tag));
  const versions = (withdrawn: string[], keep = 3): string[] => keptReleases(all, { ...POLICY, withdrawn, keep }).map(({ version }) => version);
  assert.deepEqual(versions([]), ["0.10.1", "0.10.0", "0.3.0"]);
  assert.deepEqual(versions(["0.10.1", "0.3.0"]), ["0.10.0", "0.2.0", "0.1.1"]);
  assert.deepEqual(versions([], 1), ["0.10.1"]);
  assert.throws(() => keptReleases([listed("v0.1.1")], { ...POLICY, withdrawn: ["0.1.1"] }), /no published release is left/);
  assert.equal(keptReleases(all, POLICY)[0].published, 1_798_053_467);
});

test("a release that cannot be read stops everything", () => {
  assert.throws(() => keptReleases([listed("v0.1.1"), listed("nightly")], POLICY), /does not start with v/);
  assert.throws(() => keptReleases([{ ...listed("v0.1.1"), published: "yesterday" }], POLICY), /unreadable date/);
  assert.throws(() => keptReleases([listed("v0.1.1", [])], POLICY), /has no/);
});

test("a hundred releases are read, not one more", () => {
  const lines = (count: number): string => Array.from({ length: count }, (_, patch) => `${JSON.stringify(listed(`v0.0.${patch}`))}\n`).join("");
  assert.equal(parseListed(lines(100)).length, 100);
  assert.throws(() => parseListed(lines(101)), /101 releases are published, 100 at most/);
});

test("the policy is bounded and has no unknown entry", () => {
  const policy = (change: object): string => JSON.stringify({ ...POLICY, ...change });
  assert.deepEqual(parsePolicy(policy({ withdrawn: ["0.1.1"] })), { ...POLICY, withdrawn: ["0.1.1"] });
  for (const change of [{ keep: 0 }, { keep: 11 }, { keep: "3" }, { validDays: 91 }, { validDays: 1.5 }, { renewDays: 45 }, { withdrawn: "0.1.1" }, { withdrawn: ["v0.1.1"] }, { kept: 3 }]) {
    assert.throws(() => parsePolicy(policy(change)), JSON.stringify(change));
  }
});
