import { constants, copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PACKAGES } from "../release/files.ts";
import { aptSources } from "../setup/apt.ts";
import { rpmRepository } from "../setup/rpm.ts";
import { readReleases } from "./released.ts";

const [admitted, publicKey, tree] = process.argv.slice(2);
if (!admitted || !publicKey || !tree) throw new Error("usage: build.ts <admitted releases> <public key> <new tree>");

const releases = readReleases(admitted);

mkdirSync(tree);
for (const { version } of releases) {
  for (const { released, published } of PACKAGES) {
    const target = join(tree, published(version));
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(admitted, version, released), target, constants.COPYFILE_EXCL);
  }
}
writeFileSync(join(tree, "releases.json"), `${JSON.stringify(releases)}\n`);
writeFileSync(join(tree, "playdqmj1.sources"), aptSources(readFileSync(publicKey, "utf8")));
writeFileSync(join(tree, "playdqmj1.repo"), rpmRepository);
