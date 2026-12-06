import { useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudLightning,
  FileText,
  Hammer,
  House,
  Layers,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";
import { InstantEstimator } from "@/components/instant-estimator";
import { MobileCtaBar, SiteHeader } from "@/components/site-header";
import { ProjectGallery } from "@/components/project-gallery";
import { SiteFooter } from "@/components/site-footer";
import { siteConfig } from "@/config/site.config";
import { trackCall } from "@/lib/track";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: `${siteConfig.company.name} | Dallas Roof Replacement, Storm & Hail Repair`,
      },
      {
        name: "description",
        content: `Free roof estimates in Dallas, Plano, Frisco, McKinney, Allen and Richardson. Replacement, storm and hail damage, emergency leak repair and metal roofing from a licensed local crew with a ${siteConfig.company.rating}-star reputation.`,
      },
      {
        property: "og:title",
        content: `${siteConfig.company.name} — ${siteConfig.company.tagline}`,
      },
      {
        property: "og:description",
        content:
          "Fixed written pricing, insurance-grade photo documentation and a 25-year workmanship warranty across Dallas and Collin County. Get an instant roof range or book a free inspection.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function SectionLabel({
  children,
  tone = "light",
}: {
  children: React.ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <p
      className={`eyebrow flex items-center gap-3 ${tone === "dark" ? "text-ember" : "text-copper"}`}
    >
      <span aria-hidden="true" className={`h-px w-7 ${tone === "dark" ? "bg-ember/50" : "bg-copper/50"}`} />
      {children}
    </p>
  );
}

function StarRow({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex gap-0.5 ${className}`}
      aria-label={`${siteConfig.company.rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star key={index} className="h-3.5 w-3.5 fill-copper text-copper" />
      ))}
    </div>
  );
}

const SERVICE_ICONS = {
  "roof-replacement": House,
  "storm-hail-damage": CloudLightning,
  "emergency-leak-repair": Wrench,
  "metal-roofing": Layers,
} as const;

function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <Hero />
        <TrustStrip />
        <Services />
        <Insurance />
        <GallerySection />
        <Financing />
        <Reviews />
        <Areas />
        <Faq />
      </main>
      <SiteFooter />
      <MobileCtaBar />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink text-paper">
      <div className="absolute inset-0 grid-slate opacity-70" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,oklch(0.625_0.205_42/26%),transparent_42%),radial-gradient(circle_at_88%_70%,oklch(0.5_0.09_250/30%),transparent_46%)]" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1.03fr_0.97fr] lg:items-start lg:gap-12 lg:pb-16 lg:pt-14">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-paper/25 bg-paper/[0.06] px-3 py-1.5 text-[0.625rem] font-bold uppercase tracking-[0.13em] text-paper/85">
              <BadgeCheck className="h-3.5 w-3.5 text-ember" /> {siteConfig.company.insurance}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-paper/20 bg-paper/[0.04] px-3 py-1.5 text-[0.625rem] font-bold uppercase tracking-[0.13em] text-paper/65">
              {siteConfig.company.license}
            </span>
          </div>

          <h1 className="display-xl mt-5 max-w-[15ch] text-paper">
            Dallas hail is not a maybe. Your roof should be ready.
          </h1>
          <p className="mt-5 max-w-lg text-[0.9375rem] leading-[1.8] text-paper/75">
            {siteConfig.company.name} replaces, repairs and documents roofs across Dallas and
            Collin County. One accountable crew, a fixed written price before tear-off, and
            insurance-grade photos when the storm actually hits.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <a
              href={`tel:${siteConfig.company.phoneHref}`}
              onClick={() => trackCall("hero")}
              className="btn-copper"
            >
              <Phone className="h-4 w-4" /> Call Now: {siteConfig.company.phoneDisplay}
            </a>
            <a href="/instant-quote" className="btn-ghost-dark">
              Instant roof quote <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-6 inline-flex items-center gap-3 rounded-lg border border-paper/15 bg-paper/[0.05] px-3.5 py-2.5">
            <span
              aria-hidden="true"
              className="grid h-7 w-7 place-items-center rounded-full bg-paper font-display text-[0.8125rem] font-extrabold text-[#4285F4]"
            >
              G
            </span>
            <span className="text-[0.75rem] leading-tight">
              <span className="flex items-center gap-1.5 font-extrabold">
                Google {siteConfig.company.rating}
                <Star className="h-3 w-3 fill-ember text-ember" />
              </span>
              <span className="text-paper/60">
                {siteConfig.company.reviewCount}+ verified local reviews
              </span>
            </span>
          </div>

          <ul className="mt-6 grid gap-2 border-t border-paper/15 pt-5 sm:grid-cols-3">
            {[
              "Fixed written price before tear-off",
              "We meet your adjuster on the roof",
              "25-year transferable workmanship warranty",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2 text-[0.75rem] leading-snug text-paper/75">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ember" strokeWidth={2.6} />
                {line}
              </li>
            ))}
          </ul>
        </div>

        <InstantEstimator id="instant-estimate" compact />
      </div>
    </section>
  );
}

function TrustStrip() {
  return (
    <section aria-label="Credentials" className="border-b border-border/70 bg-cream">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">
            Certified, screened and insured
          </p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:flex lg:items-center lg:gap-6">
            {siteConfig.certifications.map((cert) => (
              <li key={cert.name} className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 shrink-0 text-forest" />
                <span className="text-[0.75rem] font-bold leading-tight text-foreground/85">
                  {cert.name}
                  <span className="hidden xl:block text-[0.625rem] font-medium text-muted-foreground">
                    {cert.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionLabel>What we do</SectionLabel>
        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="display-lg max-w-[20ch]">Four jobs. One crew accountable for all of them.</h2>
          <p className="max-w-sm text-sm leading-[1.75] text-muted-foreground">
            Replacement, storm and hail, emergency leaks and metal. No call center, no
            subcontractor shuffle, no surprise line items.
          </p>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {siteConfig.services.map((service, index) => {
            const Icon = SERVICE_ICONS[service.slug as keyof typeof SERVICE_ICONS] ?? Hammer;
            return (
              <article
                key={service.slug}
                className="card-lift flex h-full flex-col rounded-lg border border-border/90 bg-card p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-[0.35rem] bg-ink text-ember">
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="numeral text-[0.6875rem] font-bold text-muted-foreground/60">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-[1.125rem] font-extrabold leading-snug">
                  {service.name}
                </h3>
                <p className="mt-2 text-[0.8125rem] leading-[1.7] text-muted-foreground">
                  {service.description}
                </p>
                <p className="mt-3 text-[0.625rem] font-extrabold uppercase tracking-[0.1em] text-copper">
                  Typical range · {service.priceRange}
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                  <a
                    href={`/services/${service.slug}`}
                    className="inline-flex items-center gap-1.5 text-[0.75rem] font-bold text-foreground transition hover:text-copper"
                  >
                    Service details <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                  <a href="/instant-quote" className="link-quiet text-[0.75rem] font-bold text-copper">
                    Get a quote
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const INSURANCE_ICONS = [FileText, ShieldCheck, Hammer] as const;

function Insurance() {
  return (
    <section id="insurance" className="scroll-mt-20 bg-ink text-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          <SectionLabel tone="dark">Storm & insurance assistance</SectionLabel>
          <h2 className="display-lg mt-4 max-w-[16ch] text-paper">
            A leak is urgent. The claim does not have to be chaos.
          </h2>
          <p className="mt-5 max-w-md text-sm leading-[1.75] text-paper/70">
            Three steps from the first phone call to a finished roof — with the photos and
            paperwork your insurer actually needs. You approve the scope before we order material.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`tel:${siteConfig.company.phoneHref}`}
              onClick={() => trackCall("insurance")}
              className="btn-copper"
            >
              <Phone className="h-3.5 w-3.5" /> 24/7 storm line
            </a>
            <a href="/services/storm-hail-damage" className="btn-ghost-dark">
              How claims work <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <ol className="divide-y divide-paper/15 border-y border-paper/15">
          {siteConfig.insuranceSteps.map((step, index) => {
            const Icon = INSURANCE_ICONS[index] ?? ShieldCheck;
            return (
              <li key={step.title} className="grid grid-cols-[auto_1fr] gap-4 py-5">
                <span className="numeral pt-0.5 text-[0.75rem] font-bold text-ember/80">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="flex items-center gap-2 font-display text-[1rem] font-extrabold text-paper">
                    <Icon className="h-4 w-4 text-ember" /> {step.title}
                  </h3>
                  <p className="mt-1.5 text-[0.8125rem] leading-[1.7] text-paper/65">{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function GallerySection() {
  return (
    <section id="gallery" className="scroll-mt-20 border-b border-border/70 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <SectionLabel>Local project gallery</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[18ch]">Drag the line. See the difference.</h2>
          </div>
          <p className="max-w-sm text-sm leading-[1.75] text-muted-foreground">
            Real neighborhoods, real material specs and the actual time on site. Filter by the
            job you are facing, then drag the comparison.
          </p>
        </div>
        <div className="mt-7">
          <ProjectGallery />
        </div>
      </div>
    </section>
  );
}

function Financing() {
  return (
    <section id="financing" className="scroll-mt-20 bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid gap-8 rounded-xl border border-paper/15 bg-paper/[0.04] p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-forest-soft px-3 py-1 text-[0.625rem] font-extrabold uppercase tracking-[0.12em] text-forest">
              <ShieldCheck className="h-3.5 w-3.5" /> Financing available
            </p>
            <h2 className="display-lg mt-3 max-w-[20ch] text-paper">
              A new roof for about{" "}
              <span className="numeral text-ember">${siteConfig.calculator.financing.sampleMonthly}/mo</span>.
            </h2>
            <p className="mt-3 max-w-xl text-[0.875rem] leading-[1.75] text-paper/70">
              Spread the project across a fixed monthly payment through vetted US lenders.{" "}
              <strong className="font-semibold text-paper">
                Checking your options does not affect your credit score
              </strong>
              . The estimator shows the term and APR before you decide.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a href="/instant-quote" className="btn-copper">
                See my monthly range <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={`tel:${siteConfig.company.phoneHref}`}
                onClick={() => trackCall("financing")}
                className="btn-ghost-dark"
              >
                <Phone className="h-3.5 w-3.5" /> Ask about financing
              </a>
            </div>
          </div>
          <div className="grid gap-2 border-t border-paper/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {["No prepayment penalty", "Soft-pull prequalification", "Decisions in minutes"].map(
              (line) => (
                <p key={line} className="flex items-center gap-2 text-[0.8125rem] text-paper/75">
                  <Check className="h-3.5 w-3.5 text-forest" strokeWidth={2.6} /> {line}
                </p>
              ),
            )}
            <p id="payments" className="scroll-mt-24 pt-1 text-[0.625rem] leading-relaxed text-paper/45">
              Deposits and final balances can also be paid by card, ACH, check or in person. Every
              invoice shows the routes available for that job.
            </p>
          </div>
        </div>
        <p className="mt-3 text-[0.625rem] leading-relaxed text-paper/40">
          Example payment shown is for illustration only and is subject to lender approval, credit
          review, taxes and any deposit. Apex Shield Roofing is not a lender.
        </p>
      </div>
    </section>
  );
}

function Reviews() {
  const trackRef = useRef<HTMLDivElement>(null);

  function scrollByCard(direction: -1 | 1) {
    const node = trackRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * (node.clientWidth * 0.82), behavior: "smooth" });
  }

  return (
    <section id="reviews" className="scroll-mt-20 border-b border-border/70 bg-cream">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <SectionLabel>Homeowner reviews</SectionLabel>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <StarRow />
              <span className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-copper">
                {siteConfig.company.rating} average · {siteConfig.company.reviewCount}+ Google reviews
              </span>
            </div>
            <h2 className="display-lg mt-3 max-w-[22ch]">
              The reviews read like neighbors, because they are.
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Previous reviews"
              className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-foreground transition hover:border-copper hover:text-copper"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Next reviews"
              className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-foreground transition hover:border-copper hover:text-copper"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:thin]"
          aria-label="Homeowner reviews carousel"
        >
          {siteConfig.reviews.map((review) => (
            <figure
              key={`${review.name}-${review.city}`}
              className="w-[86%] shrink-0 snap-start rounded-lg border border-border/90 bg-card p-5 sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.75rem)]"
            >
              <div className="flex items-center justify-between gap-3">
                <StarRow />
                <span className="text-[0.625rem] font-semibold text-muted-foreground">
                  {review.date}
                </span>
              </div>
              <blockquote className="mt-3 text-[0.9375rem] leading-[1.65] text-foreground/85">
                “{review.quote}”
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3 border-t border-border/70 pt-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-[0.6875rem] font-extrabold text-paper">
                  {review.initials}
                </span>
                <span className="min-w-0 text-[0.75rem]">
                  <span className="block font-bold">
                    {review.name}{" "}
                    <span className="font-medium text-muted-foreground">
                      · {review.neighborhood}, {review.city}
                    </span>
                  </span>
                  <span className="block text-[0.625rem] font-bold uppercase tracking-[0.08em] text-copper">
                    {review.service}
                  </span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.6875rem] text-muted-foreground">
            Reviews reflect work across Dallas, Plano, Frisco, McKinney, Allen and Richardson.
          </p>
          <a
            href="/instant-quote"
            className="link-quiet inline-flex items-center gap-2 text-[0.8125rem] font-bold text-copper"
          >
            Join them — get my range <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

const MAP_MARKERS = [
  { slug: "frisco", label: "Frisco", left: "22%", top: "16%" },
  { slug: "mckinney", label: "McKinney", left: "65%", top: "12%" },
  { slug: "plano", label: "Plano", left: "40%", top: "38%" },
  { slug: "allen", label: "Allen", left: "72%", top: "36%" },
  { slug: "richardson", label: "Richardson", left: "46%", top: "64%" },
];

function Areas() {
  return (
    <section id="areas" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-12">
          <div>
            <SectionLabel>Service areas</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[16ch]">Local roofs, local weather, local crews.</h2>
            <p className="mt-4 max-w-md text-sm leading-[1.75] text-muted-foreground">
              We work out of Dallas and cover five Collin County and north Dallas communities.
              Pick your city for hail history, permit notes and recent work nearby.
            </p>
            <div className="mt-6 grid gap-1.5">
              {siteConfig.serviceAreas.map((area) => (
                <a
                  key={area.slug}
                  href={`/areas/${area.slug}`}
                  className="group flex items-center justify-between gap-3 border-b border-border/70 py-2.5 text-[0.875rem] font-bold transition-colors hover:text-copper"
                >
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-copper" /> {area.city}
                    <span className="text-[0.625rem] font-medium text-muted-foreground">
                      {area.county}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-copper" />
                </a>
              ))}
            </div>
          </div>

          <div className="relative min-h-[19rem] overflow-hidden rounded-xl border border-border/80 bg-ink p-4 text-paper">
            <div className="absolute inset-0 grid-slate opacity-60" />
            <div className="relative flex items-center justify-between gap-3">
              <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-paper/55">
                Dallas coverage
              </p>
              <span className="rounded-full border border-paper/20 px-2.5 py-1 text-[0.5625rem] font-bold text-ember">
                24/7 storm line
              </span>
            </div>

            <div className="relative mt-3 h-[15rem]">
              <svg
                viewBox="0 0 400 260"
                className="absolute inset-0 h-full w-full"
                aria-hidden="true"
                preserveAspectRatio="none"
              >
                <path
                  d="M42 172 78 66 190 30 318 58 366 138 322 220 190 240 76 214Z"
                  fill="none"
                  stroke="oklch(1 0 0 / 0.16)"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                />
                <path d="M70 150 160 110 260 128 340 96" fill="none" stroke="oklch(1 0 0 / 0.1)" strokeWidth="1" />
                <path d="M120 200 165 128 210 178 290 150 330 196" fill="none" stroke="oklch(1 0 0 / 0.1)" strokeWidth="1" />
                <circle cx="200" cy="130" r="96" fill="none" stroke="oklch(0.625 0.205 42 / 0.22)" strokeWidth="1.5" strokeDasharray="3 7" />
              </svg>

              {MAP_MARKERS.map((marker) => (
                <a
                  key={marker.slug}
                  href={`/areas/${marker.slug}`}
                  className="absolute flex min-h-9 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-paper/20 bg-ink/85 px-2.5 py-1.5 text-[0.6875rem] font-bold text-paper backdrop-blur transition hover:border-copper hover:bg-ink"
                  style={{ left: marker.left, top: marker.top }}
                >
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-copper" />
                  {marker.label}
                </a>
              ))}

              <span className="absolute bottom-[8%] left-[24%] flex items-center gap-1.5 rounded-full bg-copper px-2.5 py-1.5 text-[0.6875rem] font-extrabold text-primary-foreground">
                <House className="h-3 w-3" /> Dallas HQ
              </span>
            </div>

            <p className="relative mt-1 text-[0.625rem] leading-relaxed text-paper/45">
              Based in Dallas · {siteConfig.company.hours} · emergency line answered 24/7
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: siteConfig.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <section id="faq" className="scroll-mt-20 border-t border-border/70 bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
          <div>
            <SectionLabel>Straight answers</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[16ch]">
              Questions before anyone climbs a ladder.
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-[1.75] text-muted-foreground">
              Price, warranty, permits and storms — the things homeowners want settled before they
              book. If yours is not here, call and ask a project manager directly.
            </p>
            <a
              href={`tel:${siteConfig.company.phoneHref}`}
              onClick={() => trackCall("faq")}
              className="mt-6 inline-flex items-center gap-2 text-[0.9375rem] font-bold text-copper"
            >
              <Phone className="h-4 w-4" /> {siteConfig.company.phoneDisplay}
            </a>
          </div>
          <div className="rounded-lg border border-border/80 bg-card px-5">
            {siteConfig.faqs.map((item) => (
              <details key={item.question} className="group border-b border-border/80 last:border-b-0">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-4 marker:hidden [&::-webkit-details-marker]:hidden">
                  <span className="text-[0.9375rem] font-bold leading-snug transition-colors group-hover:text-copper">
                    {item.question}
                  </span>
                  <Plus
                    className="mt-0.5 h-4 w-4 shrink-0 text-copper transition-transform duration-300 group-open:rotate-45"
                    strokeWidth={2.5}
                  />
                </summary>
                <p className="pb-5 pr-8 text-[0.875rem] leading-[1.75] text-muted-foreground">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
