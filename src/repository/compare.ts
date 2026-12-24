import { readReleases, requireReleased } from "./released.ts";

const [admitted, tree] = process.argv.slice(2);
if (!admitted || !tree) throw new Error("usage: compare.ts <admitted releases> <tree>");
const releases = readReleases(admitted);
requireReleased(admitted, tree, releases);
console.log(`the packages are those of ${releases.map(({ version }) => version).join(", ")}`);
