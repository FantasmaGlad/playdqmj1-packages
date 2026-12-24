import { readFileSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { PACKAGES } from "../release/files.ts";
import { parsePolicy } from "../release/policy.ts";
import type { Release } from "../release/releases.ts";
import { writeAptIndex } from "./apt.ts";
import { writePacmanIndexes } from "./pacman.ts";
import { writeRpmIndexes } from "./rpm.ts";
import { requireSameBody } from "./rpm-body.ts";

const [admitted, tree, moment] = process.argv.slice(2);
if (!admitted || !tree || !moment || !/^\d{10}$/.test(moment)) throw new Error("usage: index.ts <admitted releases> <tree> <seconds>");

const releases = JSON.parse(readFileSync(join(admitted, "releases.json"), "utf8")) as Release[];
const [newest] = releases;
if (!newest) throw new Error("no release to index");
const { validDays } = parsePolicy(readFileSync(join(import.meta.dirname, "../../packages.json"), "utf8"));

for (const { version, published } of releases) {
  for (const { format, released, published: address } of PACKAGES) {
    const file = join(tree, address(version));
    const [before, after] = [readFileSync(join(admitted, version, released)), readFileSync(file)];
    if (format === "rpm") requireSameBody(address(version), before, after);
    else if (!before.equals(after)) throw new Error(`${address(version)} differs from the released file`);
    utimesSync(file, published, published);
  }
}
writeAptIndex(join(tree, "debian"), releases.length, { now: Number(moment), validDays });
writeRpmIndexes(join(tree, "rpm"), newest.published);
writePacmanIndexes(join(tree, "arch"), newest.version, newest.published);
