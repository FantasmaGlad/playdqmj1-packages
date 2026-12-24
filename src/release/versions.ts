const VERSION = /^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/;

export function parseVersion(text: string): string {
  if (!VERSION.test(text)) throw new Error(`${JSON.stringify(text)} is not a version X.Y.Z of numbers of one to five digits`);
  return text;
}

export const isTag = (tag: string): boolean => tag.startsWith("v") && VERSION.test(tag.slice(1));

export function versionOfTag(tag: string): string {
  if (!tag.startsWith("v")) throw new Error(`the tag ${JSON.stringify(tag)} does not start with v`);
  return parseVersion(tag.slice(1));
}

export function compareVersions(one: string, other: string): number {
  const [left, right] = [one, other].map((version) => parseVersion(version).split(".").map(Number));
  const at = left?.findIndex((number, index) => number !== right?.[index]) ?? -1;
  return at < 0 ? 0 : (left?.[at] ?? 0) - (right?.[at] ?? 0);
}

export const newestFirst = (one: string, other: string): number => compareVersions(other, one);
