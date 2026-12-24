import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { drawCard } from "../scripts/share/card.ts";
import { readPng, samePixels } from "../scripts/share/png.ts";
import { SITE } from "../src/links.ts";
import { CARDS } from "../src/site/share.ts";
import { PAGES } from "./pages.ts";

const MOST_BYTES = 300 * 1024;
const image = (lang: string): Buffer => readFileSync(new URL(`../public/share/${lang}.png`, import.meta.url));

test("a shared link shows the image of its language, with its size and its text", () => {
  for (const { locale, html } of PAGES) {
    const { width, height } = readPng(image(locale.lang));
    const { title, lines } = locale.share;
    for (const [name, content] of [
      ["og:image", `${SITE}/share/${locale.lang}.png`],
      ["og:image:type", "image/png"],
      ["og:image:width", String(width)],
      ["og:image:height", String(height)],
      ["og:image:alt", [title, ...lines].join(" | ")],
    ]) assert.equal(html.split(`<meta property="${name}" content="${content}">`).length, 2, `${locale.lang}: ${name}`);
    assert.equal(html.split('<meta name="twitter:card" content="summary_large_image">').length, 2);
  }
});

test("each image is the one that the script draws, and stays light", () => {
  for (const [lang, card] of Object.entries(CARDS)) {
    assert.ok(image(lang).length <= MOST_BYTES, `${lang}: ${image(lang).length} bytes`);
    assert.ok(samePixels(readPng(image(lang)), drawCard(card)), `${lang}: run "pnpm run share"`);
  }
});
