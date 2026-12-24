import { COPY, GAME, HOME, MUSIC, REPOSITORY, ROM_MAP, SECURITY, SITE } from "../links.ts";
import { escape } from "./escape.ts";
import { LOCALES, pathOf } from "./locales/index.ts";
import type { Locale } from "./locales/text.ts";

const SITES = [HOME, GAME, ROM_MAP, MUSIC, SITE, SECURITY];

export function renderFooter(locale: Locale): string {
  const sites = SITES.map((site) => {
    const here = site === SITE ? ' aria-current="page"' : "";
    return `<a href="${site === SITE ? "" : site}${pathOf(locale)}"${here}>${new URL(site).host}</a>`;
  });
  const languages = LOCALES.map((other) => {
    const here = other === locale ? ' aria-current="page"' : "";
    return `<a href="${pathOf(other)}" lang="${other.lang}" hreflang="${other.lang}"${here}>${escape(other.name)}</a>`;
  });
  const project = [
    `<a href="${REPOSITORY}">${escape(locale.source)}</a>`,
    `<a href="${COPY}">${escape(locale.mirror)}</a>`,
    `<a href="${SECURITY}${pathOf(locale)}">${escape(locale.report)}</a>`,
  ];
  return `<footer>
<nav aria-label="${escape(locale.sites)}"><p>${sites.join(" · ")}</p></nav>
<p>${project.join(" · ")}</p>
<p>${languages.join(" · ")}</p>
<p class="rights">${escape(locale.rights)}</p>
</footer>`;
}
