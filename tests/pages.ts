import { PACKAGES, SCOOP_MANIFEST } from "../src/release/files.ts";
import type { Release } from "../src/release/releases.ts";
import { LOCALES } from "../src/site/locales/index.ts";
import { type Facts, renderPage } from "../src/site/page.ts";

const NAMES = PACKAGES.map(({ released }) => released);

export const release = (version: string, published: number, ...others: string[]): Release => ({ version, published, files: [...NAMES, ...others] });

export const FACTS: Facts = {
  fingerprint: "0123 4567 89AB CDEF 0123 4567 89AB CDEF 0123 4567",
  expires: "2031-12-24",
  releases: [release("0.2.0", 1_800_000_000, SCOOP_MANIFEST), release("0.1.9", 1_799_000_000, SCOOP_MANIFEST)],
};

export const PAGES = LOCALES.map((locale) => ({ locale, html: renderPage(locale, FACTS) }));
