import type { Policy } from "./policy.ts";
import type { Release } from "./releases.ts";
import type { Served } from "./served.ts";
import { compareVersions } from "./versions.ts";

export type Request = {
  event: string;
  requested: string;
  releases: readonly [Release, ...Release[]];
  served: Served | "none" | "unreadable";
  policy: Policy;
  now: number;
};

const DAY = 86_400;

function refuseReturn({ requested, releases: [newest], served, policy }: Request): void {
  if (requested !== "" && requested !== `v${newest.version}`) {
    throw new Error(`${JSON.stringify(requested)} is asked for, v${newest.version} is the newest release to serve`);
  }
  if (requested !== "" || served === "none") return;
  if (served === "unreadable") throw new Error(`the served versions cannot be read: name v${newest.version} by hand to publish all the same`);
  const ahead = served.versions.find((version) => compareVersions(version, newest.version) > 0 && !policy.withdrawn.includes(version));
  if (ahead) {
    throw new Error(`${ahead} is served and newer than ${newest.version}: name v${newest.version} by hand to go back to it`);
  }
}

export function reasonToPublish(request: Request): string | undefined {
  refuseReturn(request);
  const { event, requested, releases, served, policy, now } = request;
  if (requested !== "") return `${requested} was asked for by hand`;
  if (event === "push") return "the repository changed";
  if (served === "none" || served === "unreadable") return "no index is served";
  const wanted = releases.map(({ version }) => version).join(", ");
  if (served.versions.join(", ") !== wanted) return `${served.versions.join(", ")} served, ${wanted} wanted`;
  if (!served.lifetime) return "the dates of the served index cannot be read";
  const { signed, validUntil } = served.lifetime;
  const left = Math.floor((validUntil - now) / DAY);
  if (signed > now || validUntil > signed + policy.validDays * DAY) return "the served index is dated beyond its limits";
  return left < policy.renewDays ? `${left} days left before the end of the signed index` : undefined;
}
