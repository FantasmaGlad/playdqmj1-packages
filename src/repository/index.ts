import { readFileSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { PACKAGES } from "../release/files.ts";
import { parsePolicy } from "../release/policy.ts";
import { writeAptIndex } from "./apt.ts";
import { writePacmanIndexes } from "./pacman.ts";
import { readReleases, requireReleased } from "./released.ts";
import { writeRpmIndexes } from "./rpm.ts";

const [admitted, tree, moment] = process.argv.slice(2);
if (!admitted || !tree || !moment || !/^\d{10}$/.test(moment)) throw new Error("usage: index.ts <admitted releases> <tree> <seconds>");

const releases = readReleases(admitted);
const [newest] = releases;
if (!newest) throw new Error("no release to index");
const { validDays } = parsePolicy(readFileSync(join(import.meta.dirname, "../../packages.json"), "utf8"));

requireReleased(admitted, tree, releases);
for (const { version, published } of releases) {
  for (const { published: address } of PACKAGES) utimesSync(join(tree, address(version)), published, published);
}
writeAptIndex(join(tree, "debian"), releases.length, { now: Number(moment), validDays });
writeRpmIndexes(join(tree, "rpm"), newest.published);
writePacmanIndexes(join(tree, "arch"), newest.version, newest.published);
