import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CHANNELS } from "../src/channels/index.ts";
import { DEFAULT_LOCALE, LOCALES, pathOf } from "../src/site/locales/index.ts";
import { architecturesOf } from "../src/site/page.ts";

test("each README lists the channels of the page, with their icon, their systems, their architectures and their address", () => {
  for (const locale of LOCALES) {
    const inside = locale === DEFAULT_LOCALE ? "docs/" : "";
    const text = readFileSync(locale === DEFAULT_LOCALE ? "README.md" : `docs/README.${locale.lang}.md`, "utf8");
    const rows = [...text.matchAll(/^\| <img src="([^"]+)" width="20" height="20" valign="middle" alt="[^"]+">&nbsp;\*\*\[([^\]]+)\]\(([^)]+)\)\*\* \(([^)]+)\) \| (.+) \|$/gm)];
    const expected = CHANNELS.map((channel) => [
      `${inside}icons/${channel.icon}.svg`,
      channel.tool,
      `https://packages.dqmj1.wiki${pathOf(locale)}#${channel.id}`,
      channel.systems,
      architecturesOf(channel).replace(", ", locale.lang === "ja" ? "、" : ", "),
    ]);
    assert.deepEqual(rows.map(([, ...cells]) => cells), expected, locale.lang);
  }
});

test("each README gives the state of the page before its first link to the viewer", () => {
  for (const locale of LOCALES) {
    const text = readFileSync(locale.lang === "en" ? "README.md" : `docs/README.${locale.lang}.md`, "utf8").replaceAll("\u00a0", " ");
    const place = text.indexOf(`  ${locale.progress.join("<br>\n  ").replaceAll("\u00a0", " ")}\n</p>`);
    assert.ok(place > 0 && place < text.indexOf('href="https://play.dqmj1.wiki'), locale.lang);
  }
});
