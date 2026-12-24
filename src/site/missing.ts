import { escape } from "./escape.ts";
import { FAVICON } from "./favicon.ts";
import { DEFAULT_LOCALE, LOCALES, pathOf } from "./locales/index.ts";

export function renderMissing(): string {
  const languages = LOCALES.map(
    (locale) => `<p lang="${locale.lang}">${escape(locale.missing)} <a href="${pathOf(locale)}">${escape(locale.title)}</a></p>`,
  );
  return `<!doctype html>
<html lang="${DEFAULT_LOCALE.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>404 | ${escape(DEFAULT_LOCALE.title)}</title>
${FAVICON.join("\n")}
<link rel="stylesheet" href="/site.css">
</head>
<body>
<main>
<h1>404</h1>
${languages.join("\n")}
</main>
</body>
</html>
`;
}
