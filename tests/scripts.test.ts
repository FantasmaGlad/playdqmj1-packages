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

test("no shell script of the repository lacks the right to be executed", () => {
  assert.deepEqual([...MODES].filter(([, mode]) => mode !== "100755"), []);
});
