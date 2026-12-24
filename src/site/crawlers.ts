import { SITE } from "../links.ts";

export type Address = { url: string; changed: string };

export const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;

export function sitemap(addresses: readonly Address[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...addresses.map(({ url, changed }) => `  <url><loc>${url}</loc><lastmod>${changed}</lastmod></url>`),
    "</urlset>",
    "",
  ].join("\n");
}
