import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { ChatConcierge } from "@/components/chat-concierge";
import { siteConfig, fullAddress } from "@/config/site.config";
import { trackEvent } from "@/lib/track";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

const pageTitle = `${siteConfig.company.name} | Dallas Roof Replacement, Storm & Hail Repair`;
const pageDescription = `${siteConfig.company.name} repairs, replaces and inspects roofs across Dallas, Plano, Frisco, McKinney, Allen and Richardson. Free estimates, 24/7 storm response and a ${siteConfig.company.rating}-star local reputation.`;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: pageTitle },
      { name: "description", content: pageDescription },
      { name: "theme-color", content: "#1E293B" },
      { property: "og:site_name", content: siteConfig.company.name },
      { property: "og:title", content: pageTitle },
      { property: "og:description", content: pageDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: siteConfig.siteUrl },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: pageTitle },
      { name: "twitter:description", content: pageDescription },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "canonical", href: siteConfig.siteUrl },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon-32.png?v=20261130", type: "image/png", sizes: "32x32" },
      { rel: "icon", href: "/favicon.png?v=20261130", type: "image/png", sizes: "96x96" },
      { rel: "icon", href: "/icon-512.png?v=20261130", type: "image/png", sizes: "512x512" },
      {
        rel: "apple-touch-icon",
        href: "/apple-touch-icon.png?v=20261130",
        sizes: "180x180",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "RoofingContractor",
    name: siteConfig.company.name,
    url: siteConfig.siteUrl,
    telephone: siteConfig.company.phoneDisplay,
    email: siteConfig.company.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.company.address,
      addressLocality: siteConfig.company.city,
      addressRegion: siteConfig.company.state,
      postalCode: siteConfig.company.zip,
    },
    areaServed: siteConfig.serviceAreas.map((area) => ({
      "@type": "City",
      name: area.city,
    })),
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: siteConfig.company.rating,
      reviewCount: siteConfig.company.reviewCount,
    },
    priceRange: "$$–$$$",
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "07:00",
        closes: "19:00",
      },
    ],
    hasCredential: siteConfig.certifications.map((cert) => ({
      "@type": "EducationalOccupationalCredential",
      name: cert.name,
    })),
    description: `${siteConfig.company.name} provides roof replacement, storm and hail damage repair, emergency leak response and metal roofing in ${siteConfig.company.city} and surrounding communities.`,
    addressText: fullAddress,
  };

  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script
          type="application/ld+json"
          // Author-controlled config; no visitor input reaches this string.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    trackEvent("page_view", pathname);
  }, [pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      {pathname.startsWith("/admin") || pathname.startsWith("/invoice/") ? null : <ChatConcierge />}
    </QueryClientProvider>
  );
}
