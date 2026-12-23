import { parseVersion } from "./versions.ts";

export type Policy = { keep: number; withdrawn: readonly string[]; validDays: number; renewDays: number };

const LIMITS = { keep: 10, validDays: 90, renewDays: 90 } as const;

function count(name: keyof typeof LIMITS, value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > LIMITS[name]) {
    throw new Error(`packages.json: ${name} must be a whole number from 1 to ${LIMITS[name]}`);
  }
  return value;
}

export function parsePolicy(text: string): Policy {
  const { keep, withdrawn, validDays, renewDays, ...unknown } = JSON.parse(text) as Record<string, unknown>;
  if (Object.keys(unknown).length > 0) throw new Error(`packages.json: unknown entry ${Object.keys(unknown).join(", ")}`);
  if (!Array.isArray(withdrawn)) throw new Error("packages.json: withdrawn must be a list of versions");
  const policy = {
    keep: count("keep", keep),
    withdrawn: withdrawn.map((version) => parseVersion(String(version))),
    validDays: count("validDays", validDays),
    renewDays: count("renewDays", renewDays),
  };
  if (policy.renewDays >= policy.validDays) throw new Error("packages.json: renewDays must be under validDays");
  return policy;
}
