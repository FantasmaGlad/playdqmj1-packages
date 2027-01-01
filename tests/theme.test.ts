import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../public/site.css", import.meta.url), "utf8");

const luminance = (color: string): number => {
  const wide = color.length === 4 ? [...color.slice(1)].map((digit) => digit + digit) : (color.slice(1).match(/../g) ?? []);
  const [red = 0, green = 0, blue = 0] = wide
    .map((pair) => Number.parseInt(pair, 16) / 255)
    .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const contrast = (one: string, other: string): number => {
  const [high = 0, low = 0] = [luminance(one), luminance(other)].sort((left, right) => right - left);
  return (high + 0.05) / (low + 0.05);
};

const COLORED = /^(color|background|fill|stroke|[\w-]+-color)$/;
const DRAWN = /^(border|outline|column-rule|box-shadow|text-shadow|text-decoration)(-(top|right|bottom|left|block|inline)(-(start|end))?)?$/;
const FROM_THEME = /^(var\(--\w+\)|inherit|none|transparent)$/;
const OF_A_LINE = /^(-?[\d.]+(px|em|rem)?|solid|dashed|dotted|double|underline)$/;
const strays = (sheet: string): string[] =>
  [...sheet.replaceAll(/:root \{[^}]+\}/g, "").matchAll(/\{([^{}]*)\}/g)]
    .flatMap(([, body = ""]) => body.split(";"))
    .map((line) => line.trim())
    .filter((line) => {
      const [, name = "", value = ""] = /^([\w-]+)\s*:\s*([^]+?)(?:\s*!important)?$/.exec(line) ?? [];
      if (COLORED.test(name)) return !FROM_THEME.test(value);
      return DRAWN.test(name) && value.split(/[\s,]+/).some((part) => !FROM_THEME.test(part) && !OF_A_LINE.test(part));
    });

test("the text stands out in both themes, and no rule sets a color of its own", () => {
  const themes = [...css.matchAll(/:root \{([^}]+)\}/g)].map(([, body = ""]) =>
    Object.fromEntries([...body.matchAll(/--(\w+): (#[0-9a-f]+);/g)].map(([, name, color]) => [name, color])),
  );
  assert.equal(themes.length, 2);
  for (const { ink = "", muted = "", ground = "" } of themes) {
    assert.ok(contrast(ink, ground) >= 7 && contrast(muted, ground) >= 7, JSON.stringify([ink, muted, ground]));
  }
  assert.doesNotMatch(css.replaceAll(/:root \{[^}]+\}/g, ""), /#[0-9a-f]{3,8}\b|rgb|hsl/i);
  assert.match(css, /color-scheme: light dark;/);
  assert.deepEqual(strays(css), []);
});

test("a color that is named or computed is seen, wherever it is set", () => {
  for (const line of ["background: white", "color: gray", "color:CanvasText", "fill: color-mix(in srgb, red, blue)", "accent-color: red", "border: 1px solid red", "border-top-color: red", "outline: 2px solid white !important", "background: url(x) var(--ink)", "text-decoration: underline red"]) {
    assert.deepEqual(strays(`@media print { p { margin: 0; ${line} } }`), [line]);
  }
});
