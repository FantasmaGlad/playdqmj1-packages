import assert from "node:assert/strict";
import { test } from "node:test";
import { admittedFiles, PACKAGES, SCOOP_MANIFEST } from "../src/release/files.ts";
import { parsePolicy } from "../src/release/policy.ts";
import { keptReleases, type Listed, parseListed } from "../src/release/releases.ts";

const NAMES = [
  "playdqmj1_amd64.deb",
  "playdqmj1.x86_64.rpm",
  "playdqmj1-x86_64.pkg.tar.zst",
  "playdqmj1_arm64.deb",
  "playdqmj1.aarch64.rpm",
  "playdqmj1-aarch64.pkg.tar.zst",
];
const POLICY = { keep: 3, withdrawn: [], validDays: 45, renewDays: 38 };
const listed = (tag: string, files: readonly string[] = NAMES): Listed => ({ tag, published: "2026-12-23T19:17:47Z", files });

test("each package of a release has one address, with its version", () => {
  assert.deepEqual(PACKAGES.map(({ released }) => released), NAMES);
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

test("the hundred latest releases are read, and a tag that is not a version is left out with a warning", () => {
  const read = (...tags: string[]) => {
    const warnings: string[] = [];
    const kept = parseListed(tags.map((tag) => `${JSON.stringify(listed(tag))}\n`).join(""), (message) => warnings.push(message));
    return { tags: kept.map(({ tag }) => tag), warnings };
  };
  const many = Array.from({ length: 101 }, (_, at) => `v0.0.${200 - at}`);
  assert.deepEqual(read(...many.slice(0, 100)), { tags: many.slice(0, 100), warnings: [] });
  assert.deepEqual(read(...many), { tags: many.slice(0, 100), warnings: ["101 releases are published, the 100 latest are read"] });
  const { tags, warnings } = read("v0.1.1", "nightly", "v1.0.0-rc.1", "0.1.0");
  assert.deepEqual(tags, ["v0.1.1"]);
  assert.equal(warnings.length, 3);
});

test("the policy is bounded and has no unknown entry", () => {
  const policy = (change: object): string => JSON.stringify({ ...POLICY, ...change });
  assert.deepEqual(parsePolicy(policy({ withdrawn: ["0.1.1"] })), { ...POLICY, withdrawn: ["0.1.1"] });
  for (const change of [{ keep: 0 }, { keep: 11 }, { keep: "3" }, { validDays: 91 }, { validDays: 1.5 }, { renewDays: 45 }, { withdrawn: "0.1.1" }, { withdrawn: ["v0.1.1"] }, { kept: 3 }]) {
    assert.throws(() => parsePolicy(policy(change)), JSON.stringify(change));
  }
});
