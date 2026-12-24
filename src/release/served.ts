import { newestFirst, parseVersion } from "./versions.ts";

export type Lifetime = { signed: number; validUntil: number };
export type Served = { versions: readonly string[]; lifetime: Lifetime | undefined };

function date(index: string, name: "Date" | "Valid-Until"): number {
  const text = new RegExp(`^${name}: (.+)$`, "m").exec(index)?.[1];
  const seconds = Date.parse(text ?? "") / 1000;
  if (Number.isNaN(seconds)) throw new Error(`the served index has no readable ${name}`);
  return seconds;
}

export const parseLifetime = (index: string): Lifetime => ({ signed: date(index, "Date"), validUntil: date(index, "Valid-Until") });

export function parseVersions(packages: string): string[] {
  const versions = [...packages.matchAll(/^Version: (.*)$/gm)].map(([, version = ""]) => {
    if (!version.endsWith("-1")) throw new Error(`the served index lists the unknown version ${JSON.stringify(version)}`);
    return parseVersion(version.slice(0, -2));
  });
  if (versions.length === 0) throw new Error("the served index lists no version");
  return versions.sort(newestFirst);
}
