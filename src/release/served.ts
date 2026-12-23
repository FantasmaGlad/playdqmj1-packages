import { newestFirst, parseVersion } from "./versions.ts";

export type Served = { signed: number; validUntil: number; versions: readonly string[] };

function date(index: string, name: "Date" | "Valid-Until"): number {
  const text = new RegExp(`^${name}: (.+)$`, "m").exec(index)?.[1];
  const seconds = Date.parse(text ?? "") / 1000;
  if (Number.isNaN(seconds)) throw new Error(`the served index has no readable ${name}`);
  return seconds;
}

export function parseServed(index: string, packages: string): Served {
  const versions = [...packages.matchAll(/^Version: (.+)-1$/gm)].map(([, version = ""]) => parseVersion(version));
  if (versions.length === 0) throw new Error("the served index lists no version");
  return { signed: date(index, "Date"), validUntil: date(index, "Valid-Until"), versions: versions.sort(newestFirst) };
}
