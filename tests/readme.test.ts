import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CHANNELS } from "../src/channels/index.ts";
import { DEFAULT_LOCALE, LOCALES, pathOf } from "../src/site/locales/index.ts";

test("each README lists the channels of the page, with their icon, their systems and their address", () => {
  for (const locale of LOCALES) {
    const inside = locale === DEFAULT_LOCALE ? "docs/" : "";
    const text = readFileSync(locale === DEFAULT_LOCALE ? "README.md" : `docs/README.${locale.lang}.md`, "utf8");
    const rows = [...text.matchAll(/^\| <img src="([^"]+)" width="20" height="20" valign="middle" alt="[^"]+">&nbsp;\*\*\[([^\]]+)\]\(([^)]+)\)\*\* \(([^)]+)\) \|/gm)];
    const expected = CHANNELS.map(({ id, icon, tool, systems }) => [`${inside}icons/${icon}.svg`, tool, `https://packages.dqmj1.wiki${pathOf(locale)}#${id}`, systems]);
    assert.deepEqual(rows.map(([, ...cells]) => cells), expected, locale.lang);
  }
});
