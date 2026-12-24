import { admittedFiles } from "./files.ts";
import type { Policy } from "./policy.ts";
import { isTag, newestFirst, versionOfTag } from "./versions.ts";

export type Release = { version: string; published: number; files: readonly string[] };
export type Listed = { tag: string; published: string; files: readonly string[] };

const MOST_RELEASES = 100;

export function parseListed(lines: string, warn: (message: string) => void): Listed[] {
  const listed = lines.split("\n").filter((line) => line !== "").map((line) => JSON.parse(line) as Listed);
  if (listed.length > MOST_RELEASES) warn(`${listed.length} releases are published, the ${MOST_RELEASES} latest are read`);
  return listed.slice(0, MOST_RELEASES).filter(({ tag }) => {
    if (isTag(tag)) return true;
    warn(`the release ${JSON.stringify(tag)} is not vX.Y.Z and is left out`);
    return false;
  });
}

function release({ tag, published, files }: Listed): Release {
  const version = versionOfTag(tag);
  const seconds = Date.parse(published) / 1000;
  if (!Number.isInteger(seconds)) throw new Error(`${tag} has an unreadable date: ${JSON.stringify(published)}`);
  return { version, published: seconds, files: admittedFiles(version, files) };
}

export function keptReleases(listed: readonly Listed[], policy: Policy): [Release, ...Release[]] {
  const versions = listed.map((one) => ({ ...one, version: versionOfTag(one.tag) }));
  const [newest, ...older] = versions
    .filter(({ version }) => !policy.withdrawn.includes(version))
    .sort((one, other) => newestFirst(one.version, other.version))
    .slice(0, policy.keep)
    .map(release);
  if (!newest) throw new Error("no published release is left to serve");
  return [newest, ...older];
}
