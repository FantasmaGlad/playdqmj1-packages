import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_LOCALE, LOCALES, pathOf } from "../src/site/locales/index.ts";

const shape = (value: unknown): unknown => {
  if (typeof value === "string") return value.trim() === "" ? "empty" : "text";
  return Array.isArray(value)
    ? value.map((item) => shape(item))
    : Object.fromEntries(Object.entries(value as object).map(([key, item]) => [key, shape(item)]));
};

const leaves = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Object.values(value as object).flatMap(leaves);

test("a language says everything that the default one says", () => {
  for (const locale of LOCALES) {
    assert.deepEqual(shape(locale), shape(DEFAULT_LOCALE), locale.lang);
    assert.ok(!JSON.stringify(shape(locale)).includes('"empty"'), locale.lang);
  }
});

test("each sentence keeps the figures of the default language, in the same order", () => {
  const figures = (text: string): string[] => text.replaceAll("PlayDQMJ1", "").match(/\d+/g) ?? [];
  const expected = leaves(DEFAULT_LOCALE).map(figures);
  for (const locale of LOCALES) assert.deepEqual(leaves(locale).map(figures), expected, locale.lang);
});

test("a language has a standard tag, its own name and one address", () => {
  for (const { lang, name } of LOCALES) {
    assert.deepEqual(Intl.getCanonicalLocales(lang), [lang]);
    assert.equal(new Intl.DisplayNames(lang, { type: "language" }).of(lang)?.toLowerCase(), name.toLowerCase());
  }
  assert.equal(pathOf(DEFAULT_LOCALE), "/");
  assert.deepEqual(LOCALES.slice(1).map((locale) => pathOf(locale)), LOCALES.slice(1).map(({ lang }) => `/${lang}/`));
  assert.equal(new Set(LOCALES.map((locale) => pathOf(locale))).size, LOCALES.length);
});
