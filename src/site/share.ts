import { escape } from "./escape.ts";
import { SITE } from "../links.ts";
import { LOCALES } from "./locales/index.ts";
import type { Locale } from "./locales/text.ts";

export const CARDS = Object.fromEntries(LOCALES.map(({ lang, share }) => [lang, { ...share, address: new URL(SITE).host }]));

export function shareImage({ lang, share }: Locale): string[] {
  const properties: [string, string][] = [
    ["og:image", `${SITE}/share/${lang}.png`],
    ["og:image:type", "image/png"],
    ["og:image:width", "1280"],
    ["og:image:height", "640"],
    ["og:image:alt", [share.title, ...share.lines].join(" | ")],
  ];
  return [...properties.map(([name, value]) => `<meta property="${name}" content="${escape(value)}">`), '<meta name="twitter:card" content="summary_large_image">'];
}
