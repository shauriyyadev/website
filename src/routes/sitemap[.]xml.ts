import { createFileRoute } from "@tanstack/react-router";
import { siteConfig } from "@/config/site.config";

/**
 * Dynamic sitemap.
 *
 * Adding a service or a service area to `site.config.ts` adds its URL here and
 * creates the page at the same time, so the sitemap cannot drift from the site.
 */

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const base = siteConfig.siteUrl.replace(/\/+$/, "");
        const today = new Date().toISOString().slice(0, 10);

        const urls: Array<{ loc: string; priority: string; changefreq: string }> = [
          { loc: `${base}/`, priority: "1.0", changefreq: "weekly" },
          { loc: `${base}/instant-quote`, priority: "0.95", changefreq: "weekly" },
          ...siteConfig.services.map((service) => ({
            loc: `${base}/services/${service.slug}`,
            priority: "0.9",
            changefreq: "monthly",
          })),
          ...siteConfig.serviceAreas.map((area) => ({
            loc: `${base}/areas/${area.slug}`,
            priority: "0.8",
            changefreq: "monthly",
          })),
        ];

        const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

        return new Response(body, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
