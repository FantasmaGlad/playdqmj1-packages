import { constants, copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PACKAGES } from "../release/files.ts";
import type { Release } from "../release/releases.ts";
import { aptSources } from "../setup/apt.ts";
import { rpmRepository } from "../setup/rpm.ts";

const [admitted, publicKey, tree] = process.argv.slice(2);
if (!admitted || !publicKey || !tree) throw new Error("usage: build.ts <admitted releases> <public key> <new tree>");

const releases = JSON.parse(readFileSync(join(admitted, "releases.json"), "utf8")) as Release[];
const key = readFileSync(publicKey, "utf8");

mkdirSync(tree);
for (const { version } of releases) {
  for (const { released, published } of PACKAGES) {
    const target = join(tree, published(version));
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(admitted, version, released), target, constants.COPYFILE_EXCL);
  }
}
writeFileSync(join(tree, "releases.json"), `${JSON.stringify(releases.map(({ version, published }) => ({ version, published })))}\n`);
writeFileSync(join(tree, "playdqmj1.asc"), key);
writeFileSync(join(tree, "playdqmj1.sources"), aptSources(key));
writeFileSync(join(tree, "playdqmj1.repo"), rpmRepository);
