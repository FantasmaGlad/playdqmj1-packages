import { SITE } from "../links.ts";

export function siteName(): string {
  const facts = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PlayDQMJ1 packages",
    alternateName: new URL(SITE).host,
    url: `${SITE}/`,
  };
  return `<script type="application/ld+json">${JSON.stringify(facts).replaceAll("<", "\\u003c")}</script>`;
}
