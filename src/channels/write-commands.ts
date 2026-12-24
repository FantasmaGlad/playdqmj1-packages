import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPOSITORIES } from "./index.ts";

const [folder, fingerprint, previous] = process.argv.slice(2);
if (!folder || !/^[0-9A-F]{40}$/.test(fingerprint ?? "")) throw new Error("usage: write-commands.ts <new directory> <fingerprint> [<previous version>]");

for (const { id, steps } of REPOSITORIES) {
  mkdirSync(join(folder, id), { recursive: true });
  for (const [step, commands] of Object.entries(steps({ fingerprint: fingerprint ?? "", previous }))) {
    writeFileSync(join(folder, id, step), `${commands.join("\n")}\n`);
  }
}
