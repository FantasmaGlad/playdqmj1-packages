import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { ARCHITECTURES, DEBIAN_NAMES } from "../release/files.ts";
import { tool } from "./tools.ts";

export type Lifetime = { now: number; validDays: number };
export type Entry = { path: string; content: Buffer };

const DAY = 86_400;
const NAMES = ARCHITECTURES.map((architecture) => DEBIAN_NAMES[architecture]);

const sha256 = (content: Buffer): string => createHash("sha256").update(content).digest("hex");
const date = (seconds: number): string => new Date(seconds * 1000).toUTCString().replace("GMT", "UTC");

export function releaseText(entries: readonly Entry[], { now, validDays }: Lifetime): string {
  return [
    "Origin: PlayDQMJ1",
    "Label: PlayDQMJ1",
    "Suite: stable",
    "Codename: stable",
    `Date: ${date(now)}`,
    `Valid-Until: ${date(now + validDays * DAY)}`,
    "Acquire-By-Hash: yes",
    `Architectures: ${NAMES.join(" ")}`,
    "Components: main",
    "SHA256:",
    ...entries.map(({ path, content }) => ` ${sha256(content)} ${String(content.length).padStart(8)} ${path}`),
    "",
  ].join("\n");
}

function packageLists(debian: string, count: number): Entry[] {
  return NAMES.flatMap((name) => {
    const list = tool(debian, "dpkg-scanpackages", "--multiversion", "--arch", name, "pool");
    const found = list.match(/^Package: playdqmj1$/gm)?.length ?? 0;
    if (found !== count) throw new Error(`the ${name} index lists ${found} packages instead of ${count}`);
    const path = `main/binary-${name}/Packages`;
    const content = Buffer.from(list);
    return [{ path, content }, { path: `${path}.gz`, content: gzipSync(content, { level: 9 }) }];
  });
}

function write(path: string, content: string | Buffer): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

export function writeAptIndex(debian: string, count: number, lifetime: Lifetime): void {
  const suite = join(debian, "dists/stable");
  const entries = packageLists(debian, count);
  for (const { path, content } of entries) {
    write(join(suite, path), content);
    write(join(suite, dirname(path), "by-hash/SHA256", sha256(content)), content);
  }
  write(join(suite, "Release"), releaseText(entries, lifetime));
}
