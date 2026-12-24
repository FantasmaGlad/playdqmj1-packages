import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isRenewal, type Request, reasonToPublish } from "./decision.ts";
import { parsePolicy } from "./policy.ts";
import { keptReleases, parseListed } from "./releases.ts";
import { parseLifetime, parseVersions } from "./served.ts";

const [folder = ""] = process.argv.slice(2);
const { EVENT: event = "", REQUESTED: requested = "" } = process.env;
const read = (name: string): string => readFileSync(join(folder, name), "utf8");

const warn = (message: string): void => console.error(`::warning title=Packages::${message}`);
const absent = (name: string): boolean => existsSync(join(folder, `${name}.absent`));

function served<Content>(name: string, parse: (text: string) => Content): Content | undefined {
  if (!existsSync(join(folder, name))) return undefined;
  try {
    return parse(read(name));
  } catch (error) {
    warn((error as Error).message);
    return undefined;
  }
}

function servedIndex(): Request["served"] {
  if (absent("InRelease") && absent("Packages")) return "none";
  const versions = served("Packages", parseVersions);
  return versions ? { versions, lifetime: served("InRelease", parseLifetime) } : "unreadable";
}

const now = Math.floor(Date.now() / 1000);
const policy = parsePolicy(readFileSync(join(import.meta.dirname, "../../packages.json"), "utf8"));
const releases = keptReleases(parseListed(read("releases"), warn), policy);
const request: Request = { event, requested, releases, served: servedIndex(), policy, now };
const reason = reasonToPublish(request);
console.error(reason === undefined ? "nothing to publish" : `to publish: ${reason}`);
console.log(`publish=${reason !== undefined}\nrenewal=${isRenewal(request)}\nnow=${now}\nreleases=${JSON.stringify(releases)}`);
