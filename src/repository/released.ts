import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PACKAGES } from "../release/files.ts";
import type { Release } from "../release/releases.ts";
import { requireSameBody } from "./rpm-body.ts";

export const readReleases = (folder: string): Release[] => JSON.parse(readFileSync(join(folder, "releases.json"), "utf8")) as Release[];

export function requireReleased(admitted: string, tree: string, releases: readonly Release[]): void {
  for (const { version } of releases) {
    for (const { format, released, published } of PACKAGES) {
      const address = published(version);
      const [before, after] = [readFileSync(join(admitted, version, released)), readFileSync(join(tree, address))];
      if (format === "rpm") requireSameBody(address, before, after);
      else if (!before.equals(after)) throw new Error(`${address} differs from the released file`);
    }
  }
}
