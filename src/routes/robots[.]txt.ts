import { createFileRoute } from "@tanstack/react-router";
import { siteConfig } from "@/config/site.config";

/**
 * Dynamic robots.txt.
 *
 * Admin, API and customer invoice routes stay out of search results. The
 * sitemap is generated from the same config as the storefront pages.
 */

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () => {
        const base = siteConfig.siteUrl.replace(/\/+$/, "");
        const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /invoice/

Sitemap: ${base}/sitemap.xml
`;

        return new Response(body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
