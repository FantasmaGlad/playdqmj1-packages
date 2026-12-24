import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import { ARCHITECTURES, PACKAGES } from "../release/files.ts";
import { tool } from "./tools.ts";

const DATABASES = ["db", "files"] as const;

function rewrite(folder: string, database: string, newest: number): void {
  const work = mkdtempSync(join(folder, "rewrite-"));
  const content = join(work, "content");
  mkdirSync(content);
  const inside = `${basename(work)}/content`;
  tool(folder, "tar", "--extract", "--gzip", "--file", `${database}.tar.gz`, "--directory", inside);
  const owner = ["--owner=0", "--group=0", "--numeric-owner", "--mode=u=rwX,go=rX"];
  const stable = ["--format=ustar", "--sort=name", `--mtime=@${newest}`, ...owner];
  tool(folder, "tar", "--create", "--use-compress-program=gzip -9n", ...stable, "--file", `${basename(work)}/${database}`, "--directory", inside, ...readdirSync(content).sort());
  for (const name of readdirSync(folder).filter((name) => name.startsWith(database))) rmSync(join(folder, name));
  renameSync(join(work, database), join(folder, database));
  rmSync(work, { recursive: true });
}

export function writePacmanIndexes(arch: string, version: string, newest: number): void {
  for (const architecture of ARCHITECTURES) {
    const folder = join(arch, architecture);
    const newestPackage = PACKAGES.find((one) => one.format === "pacman" && one.architecture === architecture);
    if (!newestPackage) throw new Error(`no pacman package for ${architecture}`);
    tool(folder, "repo-add", "--quiet", "playdqmj1.db.tar.gz", basename(newestPackage.published(version)));
    for (const database of DATABASES) rewrite(folder, `playdqmj1.${database}`, newest);
  }
}
