import { useEffect } from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Clock,
  Hammer,
  MapPin,
  Phone,
  SearchCheck,
  ShieldCheck,
  Star,
  Wind,
} from "lucide-react";
import { InstantEstimator } from "@/components/instant-estimator";
import { MobileCtaBar, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { serviceBySlug, siteConfig } from "@/config/site.config";
import { trackCall, trackEvent } from "@/lib/track";

/**
 * `/services/:slug` — the SEO page for one service.
 *
 * The copy, price range, problem/solution, comparison highlights, common issues
 * and FAQs all come from `site.config.ts`, so adding a fifth service creates a
 * complete page and sitemap entry without touching a component.
 */

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const service = serviceBySlug(params.slug);
    if (!service) throw notFound();
    return service;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    return {
      meta: [
        {
          title: `${loaderData.name} in Dallas, TX | ${siteConfig.company.name}`,
        },
        { name: "description", content: loaderData.description },
        {
          property: "og:title",
          content: `${loaderData.name} — ${siteConfig.company.name}`,
        },
        { property: "og:description", content: loaderData.description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: `${siteConfig.siteUrl}/services/${loaderData.slug}` }],
    };
  },
  component: ServicePage,
});

const PROCESS = [
  {
    icon: Phone,
    title: "Call or send the form",
    body: "Tell us what the roof is doing. Active leaks go to the 24/7 line; planned work gets a same-week inspection.",
  },
  {
    icon: SearchCheck,
    title: "Inspect and measure",
    body: "We photograph the roof, attic and flashings, measure the surface and explain what actually needs work.",
  },
  {
    icon: Hammer,
    title: "Fix it for a fixed price",
    body: "One written scope, one price and a schedule. No change orders unless you approve them first.",
  },
  {
    icon: ShieldCheck,
    title: "Walk it through",
    body: "Magnetic nail sweep, cleanup, photo packet and the workmanship warranty are part of every job.",
  },
];

const RECOMMENDED: Record<string, string[]> = {
  "metal-roofing": ["metal", "stone"],
  "storm-hail-damage": ["impact", "architectural"],
  "emergency-leak-repair": ["architectural", "impact"],
  "roof-replacement": ["architectural", "impact"],
};

function ServicePage() {
  const service = Route.useLoaderData();
  const related = siteConfig.services.filter((item) => item.slug !== service.slug);
  const recommended = RECOMMENDED[service.slug] ?? ["architectural"];

  useEffect(() => {
    trackEvent("service_viewed", `/services/${service.slug}`, service.name);
  }, [service.name, service.slug]);

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: service.name,
    description: service.description,
    provider: {
      "@type": "RoofingContractor",
      name: siteConfig.company.name,
      telephone: siteConfig.company.phoneDisplay,
      email: siteConfig.company.email,
      url: siteConfig.siteUrl,
    },
    areaServed: siteConfig.serviceAreas.map((area) => area.city),
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: service.startingPrice,
      availability: "https://schema.org/InStock",
    },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: service.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <main>
        <section className="relative overflow-hidden bg-ink text-paper">
          <div className="absolute inset-0 grid-slate opacity-60" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_12%,oklch(0.625_0.205_42/24%),transparent_44%),radial-gradient(circle_at_88%_18%,oklch(0.5_0.09_250/28%),transparent_44%)]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pb-20 lg:pt-10">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-paper/55"
            >
              <a href="/" className="hover:text-ember">
                Home
              </a>
              <ChevronRight className="h-3 w-3" />
              <a href="/#services" className="hover:text-ember">
                Services
              </a>
              <ChevronRight className="h-3 w-3" />
              <span className="text-paper/85">{service.name}</span>
            </nav>

            <div className="mt-8 grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-14">
              <div>
                <p className="eyebrow flex items-center gap-3 text-ember">
                  <span aria-hidden="true" className="h-px w-7 bg-ember/50" />
                  {service.shortName} · Dallas &amp; Collin County
                </p>
                <h1 className="display-xl mt-4 max-w-[15ch] text-paper">
                  {service.name} done right.
                </h1>
                <p className="mt-5 max-w-lg text-[0.9375rem] leading-[1.8] text-paper/75">
                  {service.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-paper/25 bg-paper/[0.05] px-3.5 py-1.5 text-[0.6875rem] font-bold text-ember">
                    Typical range · {service.priceRange}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-paper/20 bg-paper/[0.04] px-3.5 py-1.5 text-[0.6875rem] font-bold text-paper/70">
                    <Clock className="h-3.5 w-3.5" /> Reply in 1 business day
                  </span>
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <a
                    href={`tel:${siteConfig.company.phoneHref}`}
                    onClick={() => trackCall(`service:${service.slug}`)}
                    className="btn-copper min-h-12"
                  >
                    <Phone className="h-4 w-4" /> Call {siteConfig.company.phoneDisplay}
                  </a>
                  <a href="#estimate" className="btn-ghost-dark">
                    Get a preset estimate <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="mt-8 grid gap-3 border-t border-paper/15 pt-6 sm:grid-cols-2">
                  {[
                    { icon: ShieldCheck, text: siteConfig.company.warranty },
                    {
                      icon: Star,
                      text: `${siteConfig.company.rating} ★ from ${siteConfig.company.reviewCount}+ reviews`,
                    },
                    { icon: BadgeCheck, text: `${siteConfig.company.yearsInBusiness} years · locally owned` },
                    { icon: Wind, text: "Storm and leak response 24/7" },
                  ].map((item) => (
                    <p
                      key={item.text}
                      className="flex items-start gap-2.5 text-[0.75rem] leading-relaxed text-paper/75"
                    >
                      <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
                      {item.text}
                    </p>
                  ))}
                </div>
              </div>

              <div id="estimate" className="scroll-mt-24">
                <InstantEstimator
                  id={`${service.slug}-estimate`}
                  preset={service.estimatorPreset}
                  compact
                />
              </div>
            </div>
          </div>
        </section>

        <section className="bg-background">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
              <div>
                <SectionEyebrow icon={AlertTriangle}>The problem</SectionEyebrow>
                <h2 className="display-lg mt-4 max-w-[18ch]">
                  What usually brings people here.
                </h2>
                <p className="mt-5 max-w-md text-sm leading-[1.8] text-muted-foreground">
                  {service.problem}
                </p>
                <div className="mt-7 rounded-lg border border-border/80 bg-cream p-4">
                  <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.12em] text-copper">
                    Straight answer
                  </p>
                  <p className="mt-2 text-[0.8125rem] leading-[1.75] text-foreground/80">
                    {service.solution}
                  </p>
                </div>
              </div>

              <div>
                <SectionEyebrow icon={Check}>What the written scope includes</SectionEyebrow>
                <h2 className="display-lg mt-4 max-w-[18ch]">No line items appear later.</h2>
                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {service.included.map((line) => (
                    <li
                      key={line}
                      className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-card p-3"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-copper" strokeWidth={2.6} />
                      <span className="text-[0.8125rem] leading-relaxed text-foreground/85">
                        {line}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  {service.commonIssues.map((issue) => (
                    <span
                      key={issue}
                      className="rounded-full border border-border bg-background px-2.5 py-1 text-[0.625rem] font-semibold text-muted-foreground"
                    >
                      {issue}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="materials" className="scroll-mt-20 border-y border-border/60 bg-cream">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <SectionEyebrow icon={BadgeCheck}>Material comparison</SectionEyebrow>
            <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <h2 className="display-lg max-w-[20ch]">Pick the system, not just the shingle.</h2>
              <p className="max-w-sm text-sm leading-[1.75] text-muted-foreground">
                Installed prices per square foot of roof surface, including underlayment. The
                recommended rows are highlighted for {service.shortName.toLowerCase()}.
              </p>
            </div>

            <div className="mt-7 overflow-x-auto rounded-lg border border-border/80 bg-card">
              <table className="w-full min-w-[42rem] border-collapse text-left text-[0.8125rem]">
                <caption className="sr-only">
                  Roof system comparison for {service.name} in Dallas, Texas
                </caption>
                <thead>
                  <tr className="border-b border-border/80 bg-background text-[0.625rem] uppercase tracking-[0.1em] text-muted-foreground">
                    <th scope="col" className="px-4 py-3 font-bold">
                      System
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Installed
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Lifespan
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Warranty
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Best for
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {siteConfig.calculator.materials.map((material) => {
                    const isRecommended = recommended.includes(material.key);
                    return (
                      <tr
                        key={material.key}
                        className={`border-b border-border/70 last:border-b-0 ${
                          isRecommended ? "bg-copper-soft/35" : ""
                        }`}
                      >
                        <th scope="row" className="px-4 py-3 font-bold">
                          <span className="flex flex-wrap items-center gap-2">
                            {material.label}
                            {isRecommended ? (
                              <span className="rounded-full bg-copper px-2 py-0.5 text-[0.5625rem] font-extrabold uppercase tracking-[0.06em] text-primary-foreground">
                                Recommended
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-[0.6875rem] font-normal text-muted-foreground">
                            {material.description}
                          </span>
                        </th>
                        <td className="numeral px-4 py-3 font-bold text-copper">
                          ${material.basePerSqFt.toFixed(2)}/sq ft
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{material.lifespan}</td>
                        <td className="px-4 py-3 text-muted-foreground">{material.warranty}</td>
                        <td className="px-4 py-3 text-muted-foreground">{material.bestFor}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[0.625rem] leading-relaxed text-muted-foreground">
              Prices are planning ranges, not a quote. Decking condition, access, ridge length and
              permit fees are confirmed at the free inspection.
            </p>
          </div>
        </section>

        <section className="bg-background">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <SectionEyebrow icon={Hammer}>How it goes</SectionEyebrow>
            <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <h2 className="display-lg max-w-[19ch]">Four steps, one crew, one written price.</h2>
              <p className="max-w-sm text-sm leading-[1.75] text-muted-foreground">
                No call center and no subcontractor shuffle. The person who inspects the roof is the
                person accountable for the work.
              </p>
            </div>
            <ol className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {PROCESS.map((step, index) => (
                <li key={step.title} className="rounded-lg border border-border/80 bg-card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <step.icon className="h-5 w-5 text-copper" />
                    <span className="numeral text-[0.75rem] font-bold text-muted-foreground/60">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-[0.9375rem] font-extrabold">{step.title}</h3>
                  <p className="mt-1.5 text-[0.75rem] leading-[1.7] text-muted-foreground">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-border/70 bg-background">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16">
            <div>
              <SectionEyebrow icon={MapPin}>Nearby</SectionEyebrow>
              <h2 className="display-lg mt-4 max-w-[16ch]">We are already in the neighborhood.</h2>
              <p className="mt-5 max-w-md text-sm leading-[1.75] text-muted-foreground">
                {service.name} is available across five communities around Dallas. Pick a city for
                hail history, permit notes and recent work.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {siteConfig.serviceAreas.map((area) => (
                  <a
                    key={area.slug}
                    href={`/areas/${area.slug}`}
                    className="group flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-4 py-3 text-[0.8125rem] font-semibold transition-colors hover:border-copper hover:text-copper"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-copper" /> {area.city}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-copper" />
                  </a>
                ))}
              </div>
            </div>

            <div>
              <SectionEyebrow icon={ShieldCheck}>Straight answers</SectionEyebrow>
              <h2 className="display-lg mt-4 max-w-[16ch]">{service.shortName} questions.</h2>
              <div className="mt-6 rounded-lg border border-border/80 bg-card px-5">
                {service.faqs.map((item) => (
                  <details key={item.question} className="group border-b border-border/80 last:border-b-0">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-4 marker:hidden [&::-webkit-details-marker]:hidden">
                      <span className="text-[0.875rem] font-bold leading-snug transition-colors group-hover:text-copper">
                        {item.question}
                      </span>
                      <span className="mt-0.5 text-[1rem] leading-none text-copper transition-transform duration-300 group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="pb-5 pr-8 text-[0.8125rem] leading-[1.75] text-muted-foreground">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border/70 bg-background">
          <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
            <div className="grid gap-6 rounded-xl border border-copper/30 bg-copper-soft/35 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-copper">
                  Ready when you are
                </p>
                <h2 className="display-md mt-2 max-w-[26ch]">
                  Get a fixed {service.shortName.toLowerCase()} price this week.
                </h2>
                <p className="mt-2 max-w-2xl text-[0.875rem] leading-[1.75] text-muted-foreground">
                  Free estimate, photo documentation and a written warranty. Active leak? Call the
                  24/7 line and we will advise on temporary protection first.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href="#estimate" className="btn-copper">
                  Get my estimate <ArrowRight className="h-3.5 w-3.5" />
                </a>
                <a
                  href={`tel:${siteConfig.company.phoneHref}`}
                  onClick={() => trackCall(`service-cta:${service.slug}`)}
                  className="btn-ink"
                >
                  <Phone className="h-3.5 w-3.5" /> Call now
                </a>
              </div>
            </div>

            <div className="mt-7">
              <h3 className="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Other services
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {related.map((item) => (
                  <a
                    key={item.slug}
                    href={`/services/${item.slug}`}
                    className="rounded-full border border-border bg-card px-3.5 py-1.5 text-[0.75rem] font-semibold transition-colors hover:border-copper hover:text-copper"
                  >
                    {item.name}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileCtaBar />
    </div>
  );
}

function SectionEyebrow({
  children,
  icon: Icon,
}: {
  children: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <p className="eyebrow flex items-center gap-2.5 text-copper">
      <Icon className="h-3.5 w-3.5" />
      {children}
    </p>
  );
}
