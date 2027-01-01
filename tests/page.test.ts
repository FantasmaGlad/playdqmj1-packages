import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { brotliCompressSync } from "node:zlib";
import { STEPS } from "../src/channels/channel.ts";
import { CHANNELS } from "../src/channels/index.ts";
import { escape } from "../src/site/escape.ts";
import { DEFAULT_LOCALE, pathOf } from "../src/site/locales/index.ts";
import { renderMissing } from "../src/site/missing.ts";
import { renderPage } from "../src/site/page.ts";
import { FACTS, PAGES, release } from "./pages.ts";

const MOST_BYTES = 10_240;
const EVERY = [...PAGES.map(({ html }) => html), renderMissing()];
const file = (name: string): string => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const plain = (html: string): string => html.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&");

test("the page shows, channel by channel, the commands of its package manager", () => {
  const context = { fingerprint: FACTS.fingerprint.replaceAll(" ", ""), previous: "0.1.9" };
  for (const { locale, html } of PAGES) {
    const sections = html.split("<section ").slice(1);
    assert.deepEqual(sections.map((section) => /^id="(\w+)"/.exec(section)?.[1]), CHANNELS.map(({ id }) => id), locale.lang);
    for (const [at, channel] of CHANNELS.entries()) {
      assert.ok(sections[at]?.includes(`· ${channel.id === "pacman" ? "x86_64" : "x86_64, ARM64"}</span>`), channel.id);
      const steps = channel.steps(context);
      const expected = STEPS.flatMap((step) => (steps[step] ? [[locale.steps[step], steps[step].join("\n")]] : []));
      const shown = [...(sections[at] ?? "").matchAll(/<dt>([^<]+)<\/dt><dd><pre><code>([^]*?)<\/code><\/pre><\/dd>/g)];
      assert.deepEqual(shown.map(([, step = "", commands = ""]) => [plain(step), plain(commands)]), expected, `${locale.lang} ${channel.id}`);
      const note = locale.notes[channel.id];
      if (note) assert.ok(plain(sections[at] ?? "").includes(`<p>${note}</p>`), `${locale.lang} ${channel.id}`);
      const back = locale.returns[channel.id];
      if (back) assert.equal(plain(sections[at] ?? "").includes(`<p>${back}</p>`), steps.rollback !== undefined, `${locale.lang} ${channel.id}`);
    }
  }
});

test("the page says what works, what does not and what is planned before the first command", () => {
  for (const { locale, html } of PAGES) {
    const before = html.slice(html.indexOf("<main>"), html.indexOf("<section "));
    assert.deepEqual([...before.matchAll(/<li>([^<]+)<\/li>/g)].map(([, line]) => line), locale.progress, locale.lang);
    for (const { tool } of CHANNELS) assert.ok(locale.description.includes(tool), `${locale.lang}: ${tool}`);
  }
});

test("a channel is shown once the served version holds its file, and goes back only to a version that holds it", () => {
  const without = renderPage(DEFAULT_LOCALE, { ...FACTS, releases: [release("0.1.1", 1)] });
  assert.ok(!without.includes('id="scoop"') && without.includes('id="apt"'));
  assert.ok(!without.includes(`<dt>${DEFAULT_LOCALE.steps.rollback}</dt>`));
  const first = renderPage(DEFAULT_LOCALE, { ...FACTS, releases: [release("0.1.2", 2, "playdqmj1.json"), release("0.1.1", 1)] });
  assert.ok(first.includes('id="scoop"') && !first.includes("releases/download/v0.1.1/"));
  assert.ok(!first.includes(DEFAULT_LOCALE.returns["scoop"] ?? ""));
  assert.ok(first.includes("sudo apt install playdqmj1=0.1.1-1"));
});

test("the page names the key, its fingerprint, its end and the served version", () => {
  for (const { html } of PAGES) {
    assert.ok(html.includes(`<code>${FACTS.fingerprint}</code>`) && html.includes(FACTS.expires));
    assert.ok(html.includes('<a href="/playdqmj1.asc">'));
    assert.match(html, /0\.2\.0, 2027-01-15 · <a href="https:\/\/github\.com\/FantasmaGlad\/playdqmj1-client\/releases\/tag\/v0\.2\.0"/);
  }
});

test("the footer holds the links that every site of the project shares, in their order", () => {
  for (const { locale, html } of PAGES) {
    const footer = html.slice(html.indexOf("<footer>"));
    const path = pathOf(locale);
    const { game, project } = locale.footer;
    assert.deepEqual([...footer.matchAll(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => [href, label]), [
      [`https://play.dqmj1.wiki${path}`, escape(game.play)],
      [`https://play.dqmj1.wiki${path}leaderboards`, escape(game.leaderboards)],
      [`https://play.dqmj1.wiki${path}replays`, escape(game.replays)],
      [`https://play.dqmj1.wiki${path}status`, escape(game.status)],
      [`https://dqmj1.wiki${path}project/`, escape(project.about)],
      ["https://github.com/FantasmaGlad/playdqmj1-packages", escape(project.source)],
      ["https://codeberg.org/FantasmaGlad/playdqmj1-packages", escape(project.copy)],
      [`https://reverse.dqmj1.wiki${path}`, escape(project.decompilation)],
      [`https://music.dqmj1.wiki${path}`, escape(project.music)],
      [path, escape(project.packages)],
      ["https://github.com/FantasmaGlad/playdqmj1-packages/blob/main/docs/CONTRIBUTING.md", escape(project.contribute)],
      [`https://security.dqmj1.wiki${path}`, escape(project.report)],
      ["/", "English"],
      ["/fr/", "Français"],
      ["/ja/", "日本語"],
    ]);
    assert.ok(footer.includes(`<a href="${path}" aria-current="page">${locale.footer.project.packages}</a>`), locale.lang);
    for (const holder of ["ARMOR PROJECT", "BIRD STUDIO", "SQUARE ENIX", "SUGIYAMA KOBO"]) assert.ok(footer.includes(holder), `${locale.lang}: ${holder}`);
  }
});

test("a page reads without its script, loads its own files only and stays light", () => {
  for (const html of EVERY) {
    const loaded = [...html.matchAll(/(?:src|<link rel="(?:stylesheet|icon)" href)="([^"]+)"/g)].map(([, address = ""]) => address);
    for (const address of loaded) assert.match(address, /^\/(site\.css|copy\.js|favicon\.ico|icon\.png|icons\/\w+\.svg)$/);
    assert.doesNotMatch(html, /<iframe|<style|\sstyle="|\son\w+="|@import/);
    assert.ok(brotliCompressSync(html).length <= MOST_BYTES);
    assert.equal(html.match(/<h1>/g)?.length, 1);
  }
  assert.doesNotMatch(renderMissing(), /<script/);
});

test("each icon is a file of its owner, without script nor outside address", () => {
  const icons = readdirSync(new URL("../docs/icons/", import.meta.url));
  for (const { icon } of CHANNELS) {
    assert.ok(icons.includes(`${icon}.svg`), icon);
    const svg = file(`docs/icons/${icon}.svg`);
    assert.doesNotMatch(svg, /<script|<foreignObject|<image|\son\w+=|javascript:/i, icon);
    for (const [, address = ""] of svg.matchAll(/(?:href|src)="([^"]+)"/g)) assert.match(address, /^#/, icon);
  }
});

test("the page shows no scrollbar of its own", () => {
  const css = file("public/site.css");
  assert.doesNotMatch(css, /overflow(-x|-y)?: *(auto|scroll)/);
  assert.match(css, /pre code \{ white-space: pre-wrap; overflow-wrap: anywhere; \}/);
});

test("a command or a text never becomes markup", () => {
  assert.equal(escape('<a href="x">&'), "&lt;a href=&quot;x&quot;&gt;&amp;");
  const locale = { ...DEFAULT_LOCALE, lead: "<b>", steps: { ...DEFAULT_LOCALE.steps, install: "<i>" } };
  const html = renderPage(locale, FACTS);
  assert.ok(html.includes("&lt;b&gt;") && html.includes("&lt;i&gt;") && !/<[bi]>/.test(html));
});
