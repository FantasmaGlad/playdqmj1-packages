import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHANNELS } from "../channels/index.ts";
import type { Release } from "../release/releases.ts";
import { robots, sitemap } from "./crawlers.ts";
import { readKey } from "./key.ts";
import { LOCALES, pathOf, urlOf } from "./locales/index.ts";
import { renderMissing } from "./missing.ts";
import { dayOf, renderPage } from "./page.ts";
import { TEXTS } from "./texts.ts";

const [publicKey, list, output] = process.argv.slice(2);
if (!publicKey || !list || !output) throw new Error("usage: build.ts <public key> <releases.json> <new directory>");

const root = join(import.meta.dirname, "../..");
const { fingerprint, expires } = readKey(readFileSync(publicKey, "utf8"));
const [newest, ...older] = JSON.parse(readFileSync(list, "utf8")) as Release[];
if (!newest) throw new Error("no release to present");

mkdirSync(output);
cpSync(join(root, "public"), output, { recursive: true });
mkdirSync(join(output, "icons"));
for (const { icon } of CHANNELS) cpSync(join(root, "docs/icons", `${icon}.svg`), join(output, "icons", `${icon}.svg`));
for (const locale of LOCALES) {
  const folder = join(output, pathOf(locale));
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "index.html"), renderPage(locale, { fingerprint, expires, releases: [newest, ...older] }));
}
const [changed = TEXTS.changed] = [TEXTS.changed, dayOf(newest.published)].sort().reverse();
writeFileSync(join(output, "404.html"), renderMissing());
writeFileSync(join(output, "robots.txt"), robots);
writeFileSync(join(output, "sitemap.xml"), sitemap(LOCALES.map((locale) => ({ url: urlOf(locale), changed }))));
