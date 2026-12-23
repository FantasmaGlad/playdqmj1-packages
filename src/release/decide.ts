import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { reasonToPublish } from "./decision.ts";
import { parsePolicy } from "./policy.ts";
import { keptReleases, parseListed } from "./releases.ts";
import { parseServed, type Served } from "./served.ts";

const [folder = ""] = process.argv.slice(2);
const { EVENT: event = "", REQUESTED: requested = "" } = process.env;
const read = (name: string): string => readFileSync(join(folder, name), "utf8");

function served(): Served | undefined {
  if (!existsSync(join(folder, "InRelease")) || !existsSync(join(folder, "Packages"))) return undefined;
  try {
    return parseServed(read("InRelease"), read("Packages"));
  } catch (error) {
    console.error(`::warning title=Served index::${(error as Error).message}`);
    return undefined;
  }
}

const now = Math.floor(Date.now() / 1000);
const policy = parsePolicy(readFileSync(join(import.meta.dirname, "../../packages.json"), "utf8"));
const releases = keptReleases(parseListed(read("releases")), policy);
const reason = reasonToPublish({ event, requested, releases, served: served(), policy, now });
console.error(reason === undefined ? "nothing to publish" : `to publish: ${reason}`);
console.log(`publish=${reason !== undefined}\nnow=${now}\nreleases=${JSON.stringify(releases)}`);
