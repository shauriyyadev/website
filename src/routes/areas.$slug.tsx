import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  CloudLightning,
  FileCheck2,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { InstantEstimator } from "@/components/instant-estimator";
import { MobileCtaBar, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { areaBySlug, siteConfig } from "@/config/site.config";
import { trackCall } from "@/lib/track";

/**
 * `/areas/:slug` — the local landing page.
 *
 * Each service area carries its own climate note, dated hail history, permit
 * rules, neighborhood list and recent-work highlights in `site.config.ts`. That
 * keeps the local pages substantially different from one another instead of
 * five copies of the same paragraph.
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
          title: `Roofing in ${loaderData.city}, TX | ${siteConfig.company.name}`,
        },
        {
          name: "description",
          content: `Roof replacement, storm and hail repair, emergency leaks and metal roofing in ${loaderData.city}, ${siteConfig.company.state}. Free estimates, permit handling and 24/7 leak response from ${siteConfig.company.name}.`,
        },
        {
          property: "og:title",
          content: `Roofing in ${loaderData.city} — ${siteConfig.company.name}`,
        },
        {
          property: "og:description",
          content: loaderData.climate,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: `${siteConfig.siteUrl}/areas/${loaderData.slug}` }],
    };
  },
  component: AreaPage,
});

function AreaPage() {
  const area = Route.useLoaderData();
  const nearby = siteConfig.serviceAreas.filter((item) => item.slug !== area.slug);
  const localReviews = siteConfig.reviews.filter((review) => review.city === area.city);
  const reviews = localReviews.length > 0 ? localReviews : siteConfig.reviews.slice(0, 2);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RoofingContractor",
    name: `${siteConfig.company.name} — ${area.city}`,
    url: `${siteConfig.siteUrl}/areas/${area.slug}`,
    telephone: siteConfig.company.phoneDisplay,
    email: siteConfig.company.email,
    description: `Roof replacement, storm and hail damage repair, emergency leak response and metal roofing in ${area.city}, Texas.`,
    areaServed: { "@type": "City", name: area.city },
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.company.address,
      addressLocality: siteConfig.company.city,
      addressRegion: siteConfig.company.state,
      postalCode: siteConfig.company.zip,
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: siteConfig.company.rating,
      reviewCount: siteConfig.company.reviewCount,
    },
    priceRange: "$$–$$$",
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
          <div className="absolute inset-0 grid-slate opacity-60" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_15%,oklch(0.625_0.205_42/22%),transparent_44%),radial-gradient(circle_at_82%_22%,oklch(0.5_0.09_250/28%),transparent_42%)]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pb-20 lg:pt-10">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-paper/55"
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
                <p className="eyebrow flex items-center gap-3 text-ember">
                  <span aria-hidden="true" className="h-px w-7 bg-ember/50" />
                  {area.county} · {area.zips.length} ZIP codes
                </p>
                <h1 className="display-xl mt-4 max-w-[15ch] text-paper">
                  {area.city} roofs, built for {area.county.split(" ")[0]} hail.
                </h1>
                <p className="mt-5 max-w-lg text-[0.9375rem] leading-[1.8] text-paper/75">
                  {area.climate} {siteConfig.company.name} has worked this area for{" "}
                  {siteConfig.company.yearsInBusiness} years.
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {area.zips.map((zip) => (
                    <span
                      key={zip}
                      className="numeral rounded-full border border-paper/20 bg-paper/[0.04] px-3 py-1 text-[0.6875rem] font-bold text-paper/70"
                    >
                      {zip}
                    </span>
                  ))}
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <a
                    href={`tel:${siteConfig.company.phoneHref}`}
                    onClick={() => trackCall(`area:${area.slug}`)}
                    className="btn-copper min-h-12"
                  >
                    <Phone className="h-4 w-4" /> Call {siteConfig.company.phoneDisplay}
                  </a>
                  <a href="#estimate" className="btn-ghost-dark">
                    Free {area.city} estimate <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="mt-8 grid gap-3 border-t border-paper/15 pt-6 sm:grid-cols-2">
                  {[
                    { icon: ShieldCheck, text: siteConfig.company.warranty },
                    { icon: Star, text: `${siteConfig.company.rating} ★ local reputation` },
                    { icon: FileCheck2, text: "City permit handled end to end" },
                    { icon: BadgeCheck, text: `License ${siteConfig.company.license}` },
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
                <InstantEstimator id={`${area.slug}-estimate`} compact />
              </div>
            </div>
          </div>
        </section>

        <section className="bg-background">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-border/80 bg-card p-5 sm:p-6">
                <p className="eyebrow flex items-center gap-2.5 text-copper">
                  <CloudLightning className="h-3.5 w-3.5" /> Hail &amp; weather history
                </p>
                <h2 className="display-md mt-3 text-[1.25rem]">What {area.city} has already been through.</h2>
                <p className="mt-3 text-[0.875rem] leading-[1.8] text-muted-foreground">
                  {area.hailHistory}
                </p>
              </div>
              <div className="rounded-xl border border-border/80 bg-card p-5 sm:p-6">
                <p className="eyebrow flex items-center gap-2.5 text-copper">
                  <FileCheck2 className="h-3.5 w-3.5" /> Permit notes
                </p>
                <h2 className="display-md mt-3 text-[1.25rem]">What the city requires.</h2>
                <p className="mt-3 text-[0.875rem] leading-[1.8] text-muted-foreground">
                  {area.permitNotes}
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[0.75fr_1.25fr] lg:gap-12">
              <div>
                <p className="eyebrow flex items-center gap-2.5 text-copper">
                  <MapPin className="h-3.5 w-3.5" /> Neighborhoods
                </p>
                <h2 className="display-lg mt-3">Where we are already working.</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {area.neighborhoods.map((hood) => (
                    <span
                      key={hood}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-[0.75rem] font-semibold text-foreground/80"
                    >
                      {hood}
                    </span>
                  ))}
                </div>
                <div className="mt-5 grid gap-2">
                  {area.highlights.map((highlight) => (
                    <p key={highlight} className="flex items-start gap-2 text-[0.8125rem] leading-relaxed">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-copper" strokeWidth={2.6} />
                      <span className="text-foreground/80">{highlight}</span>
                    </p>
                  ))}
                </div>
              </div>

              <div>
                <p className="eyebrow text-copper">Recent {area.city} projects</p>
                <div className="mt-3 grid gap-3">
                  {area.projects.map((project) => (
                    <article
                      key={project.neighborhood}
                      className="rounded-lg border border-border/80 bg-card p-4"
                    >
                      <p className="flex items-center gap-2 text-[0.6875rem] font-extrabold uppercase tracking-[0.1em] text-copper">
                        <MapPin className="h-3 w-3" /> {project.neighborhood}
                      </p>
                      <p className="mt-1.5 text-[0.875rem] leading-[1.7] text-foreground/85">
                        {project.summary}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border/60 bg-cream">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <p className="eyebrow text-copper">Services in {area.city}</p>
            <h2 className="display-lg mt-3 max-w-[20ch]">
              One crew for the repair, the replacement and the claim.
            </h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {siteConfig.services.map((service) => (
                <a
                  key={service.slug}
                  href={`/services/${service.slug}`}
                  className="card-lift group flex flex-col rounded-lg border border-border/80 bg-card p-5"
                >
                  <h3 className="font-display text-[1rem] font-extrabold">{service.name}</h3>
                  <p className="mt-2 text-[0.75rem] leading-[1.7] text-muted-foreground">
                    {service.description}
                  </p>
                  <p className="mt-3 text-[0.625rem] font-extrabold uppercase tracking-[0.1em] text-copper">
                    {service.priceRange}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[0.6875rem] font-bold text-copper">
                    See details{" "}
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-background">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="eyebrow text-copper">Recent work</p>
              <h2 className="display-lg mt-3 max-w-[16ch]">
                {localReviews.length > 0 ? `Neighbors in ${area.city}` : `From around ${area.county}`}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-[1.75] text-muted-foreground">
                The same written scope, photo documentation and cleanup apply whether the job is a
                one-day repair or a full tear-off.
              </p>
              <a href="/#gallery" className="btn-outline-copper mt-6 sm:max-w-xs">
                See the project gallery <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="grid gap-4">
              {reviews.map((review) => (
                <figure key={`${review.name}-${review.city}`} className="rounded-lg border border-border/80 bg-card p-5">
                  <div className="flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} className="h-3.5 w-3.5 fill-copper text-copper" />
                    ))}
                  </div>
                  <blockquote className="mt-3 text-[0.9375rem] leading-[1.65] text-foreground/85">
                    “{review.quote}”
                  </blockquote>
                  <figcaption className="mt-4 border-t border-border/70 pt-3 text-[0.75rem]">
                    <span className="font-bold">{review.name}</span>{" "}
                    <span className="text-muted-foreground">
                      · {review.neighborhood} · {review.service}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border/70 bg-background">
          <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
            <div className="grid gap-6 rounded-xl border border-copper/30 bg-copper-soft/35 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-copper">
                  {area.city} · {siteConfig.company.state}
                </p>
                <h2 className="display-md mt-2 max-w-[26ch]">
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
                  or get the instant range.
                </p>
              </div>
              <a href="#estimate" className="btn-copper">
                Get my estimate <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-7">
              <h3 className="flex items-center gap-2 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-copper" /> Nearby areas
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {nearby.map((item) => (
                  <a
                    key={item.slug}
                    href={`/areas/${item.slug}`}
                    className="rounded-full border border-border bg-card px-3.5 py-1.5 text-[0.75rem] font-semibold transition-colors hover:border-copper hover:text-copper"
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
