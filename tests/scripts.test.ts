import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const WORKFLOWS = ".github/workflows";
const MODES = new Map(
  execFileSync("git", ["ls-files", "--stage", "*.sh"], { encoding: "utf8" })
    .trimEnd()
    .split("\n")
    .map((line) => [line.split("\t")[1] ?? "", line.slice(0, 6)]),
);

test("every script that a workflow starts is in the repository and can be executed", () => {
  const started = readdirSync(WORKFLOWS).flatMap((name) =>
    [...readFileSync(`${WORKFLOWS}/${name}`, "utf8").matchAll(/(?:\.github\/)?scripts\/[\w/-]+\.sh/g)].map(([path]) => path),
  );
  assert.ok(started.includes("scripts/wait-served.sh") && started.includes(".github/scripts/decide.sh"));
  for (const path of new Set(started)) assert.equal(MODES.get(path), "100755", path);
});

const PUBLISH = readFileSync(`${WORKFLOWS}/publish.yml`, "utf8");
const JOBS = new Map(PUBLISH.slice(PUBLISH.indexOf("\njobs:\n")).split(/\n  (?=[a-z-]+:\n)/).slice(1).map((job) => [job.slice(0, job.indexOf(":")), job]));
const fields = (name: string): string[] =>
  [...JOBS].flatMap(([job, text]) => [...text.matchAll(new RegExp(`\\n    ${name}: (.+)`, "g"))].map(([, value]) => `${job}: ${value}`));
const ENVIRONMENTS = [...JOBS].flatMap(([job, text]) =>
  [...text.matchAll(/\n    environment:((?:\n {6}.+)+)/g)].map(([, lines]) => `${job}: ${lines?.trim().split(/\n +/).join(", ")}`));

test("nothing is published before the admission, the signature, the check of every file and the trials", () => {
  assert.deepEqual(fields("needs"), [
    "admit: decide",
    "site: admit",
    "build: admit",
    "sign-packages: build",
    "index: [decide, sign-packages]",
    "sign-indexes: [decide, index]",
    "assemble: [admit, site, sign-indexes]",
    "check: [decide, assemble]",
    "publish: check",
    "verify: publish",
    "announce: [site, verify]",
    "prune: publish",
  ]);
  assert.deepEqual(fields("if"), ["admit: needs.decide.outputs.publish == 'true'", "announce: needs.site.outputs.changed != ''"]);
  assert.deepEqual(fields("environment"), []);
  assert.deepEqual(ENVIRONMENTS, [
    "sign-packages: name: packages, deployment: false",
    "sign-indexes: name: packages, deployment: false",
    "publish: name: github-pages, url: ${{ steps.pages.outputs.page_url }}",
  ]);
  assert.doesNotMatch(PUBLISH, /pull_request|continue-on-error/);
  const guards = ["repository/compare.ts admitted tree\n", "check-repositories.sh public/playdqmj1.asc tree 38\n", "assemble.sh pages tree site\n", "upload-pages-artifact@"];
  const places = guards.map((guard) => JOBS.get("assemble")?.indexOf(guard) ?? -1);
  assert.ok(places.every((place, at) => place > (places[at - 1] ?? 0)), String(places));
  assert.match(JOBS.get("index") ?? "", /admit-versions\.sh admitted\n[^]*index\.ts admitted tree[^]*diff -r/);
  assert.match(JOBS.get("check") ?? "", /run: scripts\/try\/check-system\.sh "\$RUNNER_TEMP\/trial" "\$SYSTEM"$/m);
});
