import { join } from "node:path";
import { ARCHITECTURES } from "../release/files.ts";
import { tool } from "./tools.ts";

export function writeRpmIndexes(rpm: string, newest: number): void {
  for (const architecture of ARCHITECTURES) {
    const dates = ["--revision", String(newest), "--set-timestamp-to-revision"];
    tool(join(rpm, architecture), "createrepo_c", "--quiet", ...dates, "--no-database", "--general-compress-type", "gz", ".");
  }
}
