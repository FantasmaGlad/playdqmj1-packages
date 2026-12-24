import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { robots, sitemap } from "../src/site/crawlers.ts";
import { LOCALES, pathOf, urlOf } from "../src/site/locales/index.ts";
import { renderMissing } from "../src/site/missing.ts";
import { TEXTS } from "../src/site/texts.ts";
import { PAGES } from "./pages.ts";

const capture = (html: string, pattern: RegExp): string => {
  const found = [...html.matchAll(new RegExp(pattern, "g"))];
  assert.equal(found.length, 1, String(pattern));
  return found[0]?.[1] ?? "";
};
const digest = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);

test("a page names its language and its address, and links to every language", () => {
  for (const { locale, html } of PAGES) {
    const where = pathOf(locale);
    assert.ok(html.includes(`<html lang="${locale.lang}">`), where);
    assert.ok(html.includes(`<link rel="canonical" href="${urlOf(locale)}">`), where);
    assert.ok(html.includes(`<link rel="alternate" hreflang="x-default" href="https://packages.dqmj1.wiki/">`), where);
    for (const other of LOCALES) {
      const { lang, name } = other;
      const here = other === locale ? ' aria-current="page"' : "";
      assert.ok(html.includes(`<link rel="alternate" hreflang="${lang}" href="${urlOf(other)}">`), where);
      assert.ok(html.includes(`<a href="${pathOf(other)}" lang="${lang}" hreflang="${lang}"${here}>${name}</a>`), where);
    }
  }
});

test("a page has a title and a description of its own", () => {
  const titles = PAGES.map(({ html }) => capture(html, /<title>([^<]+)<\/title>/));
  const descriptions = PAGES.map(({ html }) => capture(html, /<meta name="description" content="([^"]+)">/));
  assert.equal(new Set(titles).size, PAGES.length);
  assert.equal(new Set(descriptions).size, PAGES.length);
  for (const text of titles) assert.ok(text.includes("PlayDQMJ1") && text.length <= 60, `${text.length} ${text}`);
  for (const text of descriptions) assert.ok(text.length >= 50 && text.length <= 160, `${text.length} ${text}`);
});

test("a shared link shows the address, the language and the text of the page", () => {
  for (const { locale, html } of PAGES) {
    const property = (name: string): string => capture(html, new RegExp(`<meta property="${name}" content="([^"]+)">`));
    assert.equal(property("og:url"), urlOf(locale));
    assert.equal(property("og:locale"), locale.territory);
    assert.equal(property("og:site_name"), "PlayDQMJ1 packages");
    assert.equal(property("og:title"), capture(html, /<title>([^<]+)<\/title>/));
    assert.equal(property("og:description"), capture(html, /<meta name="description" content="([^"]+)">/));
    assert.equal(html.split('"og:locale:alternate"').length, LOCALES.length);
    assert.ok(locale.territory.startsWith(`${locale.lang}_`));
  }
});

test("the address of the site alone names the site", () => {
  const named = PAGES.filter(({ html }) => html.includes("application/ld+json"));
  assert.deepEqual(named.map(({ locale }) => urlOf(locale)), ["https://packages.dqmj1.wiki/"]);
  const facts = capture(named[0]?.html ?? "", /<script type="application\/ld\+json">([^<]+)<\/script>/);
  assert.deepEqual(JSON.parse(facts), {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PlayDQMJ1 packages",
    alternateName: "packages.dqmj1.wiki",
    url: "https://packages.dqmj1.wiki/",
  });
});

test("the sitemap gives every address once, with the day of its last change", () => {
  const xml = sitemap(LOCALES.map((locale) => ({ url: urlOf(locale), changed: TEXTS.changed })));
  const listed = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod><\/url>/g)];
  assert.deepEqual(listed.map(([, url]) => url).sort(), PAGES.map(({ locale }) => urlOf(locale)).sort());
  assert.equal(robots, "User-agent: *\nAllow: /\n\nSitemap: https://packages.dqmj1.wiki/sitemap.xml\n");
  for (const { html } of PAGES) assert.doesNotMatch(html, /noindex/i);
});

test("a page whose content changes changes its day too", () => {
  const seen = [/<title>([^<]+)<\/title>/, /<meta name="description" content="([^"]+)">/, /<body[^>]*>([^]*)<\/body>/];
  const current = digest(PAGES.map(({ html }) => seen.map((pattern) => capture(html, pattern))));
  assert.equal(current, TEXTS.digest, `src/site/texts.ts: set "changed" to today and "digest" to ${current}`);
  assert.ok(TEXTS.changed <= new Date().toISOString().slice(0, 10), TEXTS.changed);
});

test("the page of an absent address stays out of the search engines and leads to every language", () => {
  const html = renderMissing();
  assert.ok(html.includes('<meta name="robots" content="noindex">'));
  assert.ok(!html.includes("canonical") && !html.includes("<script"));
  for (const locale of LOCALES) {
    assert.ok(html.includes(`<p lang="${locale.lang}">${locale.missing} <a href="${pathOf(locale)}">`), locale.lang);
  }
});
