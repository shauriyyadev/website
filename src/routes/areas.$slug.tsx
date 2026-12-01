import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { QuoteForm } from "@/components/quote-form";
import { MobileCtaBar, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { areaBySlug, siteConfig } from "@/config/site.config";
import { trackCall } from "@/lib/track";

/**
 * `/areas/:slug` — the local landing page.
 *
 * Each service area carries its own climate note, ZIP list and recent-work
 * highlights in `site.config.ts`. That keeps the local pages substantially
 * different from one another instead of five copies of the same paragraph.
 */

export const Route = createFileRoute("/areas/$slug")({
  loader: ({ params }) => {
    const area = areaBySlug(params.slug);
    if (!area) throw notFound();
    return area;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    return {
      meta: [
        {
          title: `Roofing in ${loaderData.city}, ${siteConfig.company.state} | ${siteConfig.company.name}`,
        },
        {
          name: "description",
          content: `Roof repair, replacement, storm damage and inspections in ${loaderData.city}, ${siteConfig.company.state}. Free estimates and 24/7 leak response from ${siteConfig.company.name}.`,
        },
        {
          property: "og:title",
          content: `Roofing in ${loaderData.city} — ${siteConfig.company.name}`,
        },
        {
          property: "og:description",
          content: loaderData.climate,
        },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: `${siteConfig.siteUrl}/areas/${loaderData.slug}` }],
    };
  },
  component: AreaPage,
});

function AreaPage() {
  const area = Route.useLoaderData();
  const nearby = siteConfig.serviceAreas.filter((item) => item.slug !== area.slug).slice(0, 4);
  const localReviews = siteConfig.reviews.filter((review) => review.city === area.city);
  const reviews = localReviews.length > 0 ? localReviews : siteConfig.reviews.slice(0, 2);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RoofingContractor",
    name: `${siteConfig.company.name} — ${area.city}`,
    url: `${siteConfig.siteUrl}/areas/${area.slug}`,
    telephone: siteConfig.company.phoneDisplay,
    areaServed: { "@type": "City", name: area.city },
    address: {
      "@type": "PostalAddress",
      addressLocality: siteConfig.company.city,
      addressRegion: siteConfig.company.state,
      postalCode: siteConfig.company.zip,
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main>
        <section className="relative overflow-hidden bg-ink text-paper">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_15%,oklch(0.55_0.16_55/32%),transparent_46%),radial-gradient(circle_at_82%_22%,oklch(0.5_0.18_28/20%),transparent_42%)]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pb-20 lg:pt-10">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-paper/60"
            >
              <a href="/" className="hover:text-ember">
                Home
              </a>
              <ChevronRight className="h-3 w-3" />
              <a href="/#areas" className="hover:text-ember">
                Service areas
              </a>
              <ChevronRight className="h-3 w-3" />
              <span className="text-paper/85">{area.city}</span>
            </nav>

            <div className="mt-8 grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-14">
              <div>
                <p className="eyebrow flex items-center gap-3 text-ember/90">
                  <span aria-hidden="true" className="h-px w-7 bg-ember/40" />
                  Service area · {area.zips.length} ZIP codes
                </p>
                <h1 className="display-xl mt-4 max-w-[15ch] text-paper">
                  Roofs in {area.city}, handled locally.
                </h1>
                <p className="mt-5 max-w-lg text-[0.9375rem] leading-[1.8] text-paper/75">
                  {area.climate} {siteConfig.company.name} has worked this area for{" "}
                  {siteConfig.company.yearsInBusiness} years.
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {area.zips.map((zip) => (
                    <span
                      key={zip}
                      className="numeral rounded-full border border-paper/20 bg-paper/[0.04] px-3 py-1 text-[0.6875rem] font-bold text-paper/75"
                    >
                      {zip}
                    </span>
                  ))}
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <a
                    href={`tel:${siteConfig.company.phoneHref}`}
                    onClick={() => trackCall(`area:${area.slug}`)}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[oklch(0.52_0.21_28)] px-5 py-3 text-[0.8125rem] font-extrabold text-paper transition hover:bg-[oklch(0.46_0.21_28)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ember/30"
                  >
                    <Phone className="h-4 w-4" /> Call {siteConfig.company.phoneDisplay}
                  </a>
                  <a href="#estimate" className="btn-copper">
                    Free {area.city} estimate <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="mt-8 grid gap-3 border-t border-paper/15 pt-6 sm:grid-cols-2">
                  {[
                    { icon: ShieldCheck, text: siteConfig.company.warranty },
                    { icon: Star, text: `${siteConfig.company.rating} ★ local reputation` },
                    { icon: Clock, text: "Emergency line answered 24/7" },
                    { icon: BadgeCheck, text: `License ${siteConfig.company.license}` },
                  ].map((item) => (
                    <p
                      key={item.text}
                      className="flex items-start gap-2.5 text-[0.75rem] leading-relaxed text-paper/75"
                    >
                      <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-copper-glow" />
                      {item.text}
                    </p>
                  ))}
                </div>
              </div>

              <div
                id="estimate"
                className="scroll-mt-24 rounded-2xl border border-paper/20 bg-paper p-5 text-foreground shadow-[0_30px_80px_-40px_oklch(0_0_0/70%)] sm:p-7"
              >
                <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-copper">
                  Free, no-obligation estimate
                </p>
                <h2 className="display-md mt-1.5 text-[1.375rem]">
                  Book a {area.city} roof inspection.
                </h2>
                <p className="mt-2 text-[0.75rem] leading-relaxed text-muted-foreground">
                  A project manager will call within one business day. Active leak? Use the phone
                  number on this page instead.
                </p>
                <div className="mt-5">
                  <QuoteForm
                    source={`area:${area.slug}`}
                    page={`/areas/${area.slug}`}
                    initialService="Roof Inspection"
                    compact
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-background">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <p className="eyebrow flex items-center gap-3 text-copper">
                <span aria-hidden="true" className="h-px w-7 bg-copper/40" />
                Local conditions
              </p>
              <h2 className="display-lg mt-4 max-w-[16ch]">What {area.city} roofs deal with.</h2>
              <p className="mt-5 max-w-md text-sm leading-[1.75] text-muted-foreground">{area.climate}</p>
              <a href="#estimate" className="btn-outline-copper mt-6 sm:max-w-xs">
                Get the local inspection <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="grid gap-3">
              {area.highlights.map((highlight) => (
                <div
                  key={highlight}
                  className="flex items-start gap-3 rounded-xl border border-border/80 bg-card p-4"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-copper" strokeWidth={2.5} />
                  <p className="text-[0.8125rem] leading-relaxed text-foreground/85">{highlight}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-border/60 bg-cream">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <p className="eyebrow flex items-center gap-3 text-copper">
              <span aria-hidden="true" className="h-px w-7 bg-copper/40" />
              Services in {area.city}
            </p>
            <h2 className="display-lg mt-4 max-w-[20ch]">One crew for the repair, the replacement and the claim.</h2>
            <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {siteConfig.services.map((service) => (
                <a
                  key={service.slug}
                  href={`/services/${service.slug}`}
                  className="card-lift group rounded-xl border border-border/80 bg-card p-5"
                >
                  <h3 className="text-[1rem] font-bold">{service.name}</h3>
                  <p className="mt-2 text-[0.75rem] leading-[1.7] text-muted-foreground">
                    {service.description}
                  </p>
                  <p className="mt-3 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-copper">
                    {service.priceRange}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[0.6875rem] font-bold text-copper">
                    See details{" "}
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-background">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="eyebrow flex items-center gap-3 text-copper">
                <span aria-hidden="true" className="h-px w-7 bg-copper/40" />
                Recent work
              </p>
              <h2 className="display-lg mt-4 max-w-[16ch]">
                {localReviews.length > 0 ? `Neighbors in ${area.city}` : "From around the area"}
              </h2>
              <p className="mt-5 max-w-md text-sm leading-[1.75] text-muted-foreground">
                The same written scope, photo documentation and cleanup apply whether the job is a
                one-day repair or a full tear-off.
              </p>
            </div>
            <div className="grid gap-4">
              {reviews.map((review) => (
                <figure key={`${review.name}-${review.city}`} className="rounded-xl border border-border/80 bg-card p-6">
                  <div className="flex gap-1" aria-label={`${siteConfig.company.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} className="h-3.5 w-3.5 fill-copper text-copper" />
                    ))}
                  </div>
                  <blockquote className="mt-3 font-display text-[1.0625rem] leading-[1.65] text-foreground/85">
                    “{review.quote}”
                  </blockquote>
                  <figcaption className="mt-4 border-t border-border/70 pt-3 text-[0.75rem]">
                    <span className="font-bold">{review.name}</span>{" "}
                    <span className="text-muted-foreground">· {review.city} · {review.service}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border/70 bg-background">
          <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 sm:pb-24">
            <div className="grid gap-6 rounded-2xl border border-copper/25 bg-copper-soft/35 p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-copper">
                  {area.city} · {siteConfig.company.state}
                </p>
                <h2 className="display-md mt-2 max-w-[24ch]">
                  Get a real number before anyone climbs the roof.
                </h2>
                <p className="mt-2 max-w-2xl text-[0.875rem] leading-[1.75] text-muted-foreground">
                  Free estimate, fixed written price and a transferable workmanship warranty. Call{" "}
                  <a
                    href={`tel:${siteConfig.company.phoneHref}`}
                    onClick={() => trackCall(`area-cta:${area.slug}`)}
                    className="font-bold text-copper"
                  >
                    {siteConfig.company.phoneDisplay}
                  </a>{" "}
                  or send the form.
                </p>
              </div>
              <a href="#estimate" className="btn-copper">
                Book free inspection <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-8">
              <h3 className="flex items-center gap-2 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-copper" /> Nearby areas
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {nearby.map((item) => (
                  <a
                    key={item.slug}
                    href={`/areas/${item.slug}`}
                    className="rounded-full border border-border bg-card px-3.5 py-1.5 text-[0.75rem] font-semibold transition-colors hover:border-copper/50 hover:text-copper"
                  >
                    {item.city}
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
