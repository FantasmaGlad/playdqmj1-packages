import { type Channel, STEPS } from "../channels/channel.ts";
import { servedChannels } from "../channels/index.ts";
import { CLIENT } from "../links.ts";
import type { Release } from "../release/releases.ts";
import { escape } from "./escape.ts";
import { FAVICON } from "./favicon.ts";
import { renderFooter } from "./footer.ts";
import { DEFAULT_LOCALE, LOCALES, urlOf } from "./locales/index.ts";
import type { Locale } from "./locales/text.ts";
import { shareImage } from "./share.ts";
import { siteName } from "./structured.ts";

export type Facts = { fingerprint: string; expires: string; releases: readonly [Release, ...Release[]] };

export const architecturesOf = ({ architectures = "x86_64, ARM64" }: Channel): string => architectures;

export const dayOf = (seconds: number): string => new Date(seconds * 1000).toISOString().slice(0, 10);

function sharing(locale: Locale): string[] {
  const properties = [
    ["og:type", "website"],
    ["og:site_name", DEFAULT_LOCALE.title],
    ["og:title", locale.head],
    ["og:description", locale.description],
    ["og:url", urlOf(locale)],
    ["og:locale", locale.territory],
    ...LOCALES.filter((other) => other !== locale).map((other) => ["og:locale:alternate", other.territory]),
  ];
  return properties.map(([name, value = ""]) => `<meta property="${name}" content="${escape(value)}">`);
}

function head(locale: Locale): string {
  const alternates = [...LOCALES.map((other) => [other.lang, urlOf(other)]), ["x-default", urlOf(DEFAULT_LOCALE)]];
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escape(locale.head)}</title>`,
    `<meta name="description" content="${escape(locale.description)}">`,
    `<link rel="canonical" href="${urlOf(locale)}">`,
    ...alternates.map(([language, href]) => `<link rel="alternate" hreflang="${language}" href="${href}">`),
    ...sharing(locale),
    ...shareImage(locale),
    ...(locale === DEFAULT_LOCALE ? [siteName()] : []),
    ...FAVICON,
    '<link rel="stylesheet" href="/site.css">',
    '<script src="/copy.js" defer></script>',
  ].join("\n");
}

function intro(locale: Locale, { fingerprint, expires, releases: [newest] }: Facts): string {
  const { key, version } = locale;
  return `<header>
<h1>${escape(locale.title)}</h1>
<p class="lead">${escape(locale.lead)}</p>
<ul class="progress">
${locale.progress.map((line) => `<li>${escape(line)}</li>`).join("\n")}
</ul>
<p>${escape(version.current)} ${newest.version}, ${dayOf(newest.published)} · <a href="${CLIENT}/releases/tag/v${newest.version}" lang="en" hreflang="en">${escape(version.notes)}</a></p>
<p>${escape(key.file)} <a href="/playdqmj1.asc">playdqmj1.asc</a> · ${escape(key.fingerprint)} <code>${fingerprint}</code> · ${escape(key.expires)} ${expires}</p>
<p>${escape(key.compare)}</p>
</header>`;
}

function section(channel: Channel, locale: Locale, { fingerprint, releases }: Facts): string {
  const steps = channel.steps({ fingerprint: fingerprint.replaceAll(" ", ""), previous: previousOf(channel, releases) });
  const rows = STEPS.flatMap((step) => {
    const commands = steps[step];
    return commands ? [`<div><dt>${escape(locale.steps[step])}</dt><dd><pre><code>${escape(commands.join("\n"))}</code></pre></dd></div>`] : [];
  });
  const notes = [locale.notes[channel.id], steps.rollback && locale.returns[channel.id]].filter((note) => note !== undefined);
  return `<section id="${channel.id}">
<h2><img src="/icons/${channel.icon}.svg" width="20" height="20" alt=""> ${escape(channel.systems)} (${channel.tool}) <span class="arch">· ${architecturesOf(channel)}</span></h2>${notes.map((note) => `\n<p>${escape(note)}</p>`).join("")}
<dl class="steps">
${rows.join("\n")}
</dl>
</section>`;
}

function previousOf({ file }: Channel, [, previous]: readonly Release[]): string | undefined {
  return previous && (file === undefined || previous.files.includes(file)) ? previous.version : undefined;
}

export function renderPage(locale: Locale, facts: Facts): string {
  const [copy, copied] = locale.copy;
  const { text, link } = locale.installers;
  return `<!doctype html>
<html lang="${locale.lang}">
<head>
${head(locale)}
</head>
<body data-copy="${escape(copy)}" data-copied="${escape(copied)}">
<main>
${intro(locale, facts)}
${servedChannels(facts.releases[0]).map((channel) => section(channel, locale, facts)).join("\n")}
<p>${escape(text)} <a href="${CLIENT}/releases/latest" lang="en" hreflang="en">${escape(link)}</a>.</p>
</main>
${renderFooter(locale)}
</body>
</html>
`;
}
