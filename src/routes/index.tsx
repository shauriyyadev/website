import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Hammer,
  House,
  MapPin,
  Phone,
  Plus,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Wind,
} from "lucide-react";
import { BeforeAfterSlider } from "@/components/before-after-slider";
import { QuoteForm } from "@/components/quote-form";
import { MobileCtaBar, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { configuredPaymentProviders, siteConfig } from "@/config/site.config";
import { trackCall, trackEvent } from "@/lib/track";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: `${siteConfig.company.name} | Roof Repair, Replacement & 24/7 Storm Help`,
      },
      {
        name: "description",
        content: `Free roof estimates in ${siteConfig.company.city} and surrounding areas. Repair, replacement, storm damage and inspections from a licensed local crew with a ${siteConfig.company.rating}-star reputation.`,
      },
      {
        property: "og:title",
        content: `${siteConfig.company.name} — ${siteConfig.company.tagline}`,
      },
      {
        property: "og:description",
        content: `Licensed roof repair, replacement and 24/7 storm response across ${siteConfig.company.city}. Get an instant cost range or book a free inspection.`,
      },
    ],
  }),
  component: HomePage,
});

const money = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function SectionLabel({
  children,
  tone = "light",
}: {
  children: React.ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <p
      className={`eyebrow flex items-center gap-3 ${tone === "dark" ? "text-ember/90" : "text-copper"}`}
    >
      <span
        aria-hidden="true"
        className={`h-px w-7 ${tone === "dark" ? "bg-ember/40" : "bg-copper/40"}`}
      />
      {children}
    </p>
  );
}

function StarRow() {
  return (
    <div className="flex gap-1" aria-label={`${siteConfig.company.rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star key={index} className="h-3.5 w-3.5 fill-copper text-copper" />
      ))}
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink text-paper">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,oklch(0.55_0.16_55/35%),transparent_45%),radial-gradient(circle_at_85%_20%,oklch(0.5_0.18_28/22%),transparent_40%)]" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-14 lg:pb-20 lg:pt-16">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-paper/25 bg-paper/[0.05] px-3 py-1.5 text-[0.625rem] font-bold uppercase tracking-[0.13em] text-ember/90">
              <BadgeCheck className="h-3.5 w-3.5" /> {siteConfig.company.insurance}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-paper/20 bg-paper/[0.04] px-3 py-1.5 text-[0.625rem] font-bold uppercase tracking-[0.13em] text-paper/70">
              License {siteConfig.company.license}
            </span>
          </div>

          <h1 className="display-xl mt-5 max-w-[15ch] text-paper">
            Storm damage now, or a roof that is finally done right.
          </h1>
          <p className="mt-5 max-w-lg text-[0.9375rem] leading-[1.8] text-paper/75">
            {siteConfig.company.name} has protected {siteConfig.company.city}-area homes for{" "}
            {siteConfig.company.yearsInBusiness} years. Fixed written pricing, photo documentation
            and a crew that answers the phone when the ceiling is dripping.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={`tel:${siteConfig.company.phoneHref}`}
              onClick={() => trackCall("hero_emergency")}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[oklch(0.52_0.21_28)] px-5 py-3 text-[0.8125rem] font-extrabold text-paper shadow-[0_18px_36px_-22px_oklch(0.35_0.2_28/80%)] transition hover:bg-[oklch(0.46_0.21_28)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ember/30"
            >
              <Phone className="h-4 w-4" /> Active leak / storm damage (24/7)
            </a>
            <a href="#calculator" className="btn-copper">
              Calculate roof cost <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-8 grid gap-3 border-t border-paper/15 pt-6 sm:grid-cols-2">
            {[
              { icon: ShieldCheck, text: siteConfig.company.warranty },
              {
                icon: Star,
                text: `${siteConfig.company.rating} ★ from ${siteConfig.company.reviewCount.toLocaleString("en-US")}+ local reviews`,
              },
              { icon: Clock, text: "Emergency line answered 24/7" },
              {
                icon: BadgeCheck,
                text: `${siteConfig.company.yearsInBusiness} years · locally owned`,
              },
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
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-copper">
                Free, no-obligation estimate
              </p>
              <h2 className="display-md mt-1.5 text-[1.375rem]">Tell us what the roof is doing.</h2>
            </div>
            <span className="hidden rounded-full bg-copper-soft px-2.5 py-1 text-[0.625rem] font-bold text-copper-soft-foreground sm:inline-flex">
              Reply in 1 business day
            </span>
          </div>
          <p className="mt-3 text-[0.75rem] leading-relaxed text-muted-foreground">
            A real project manager reads every request. Active leak? Call{" "}
            <a
              href={`tel:${siteConfig.company.phoneHref}`}
              onClick={() => trackCall("hero_form")}
              className="font-bold text-copper"
            >
              {siteConfig.company.phoneDisplay}
            </a>{" "}
            instead.
          </p>
          <div className="mt-5">
            <QuoteForm source="hero" page="/#estimate" compact />
          </div>
        </div>
      </div>
    </section>
  );
}

function useServiceView(service: string) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    let fired = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || fired) continue;
          fired = true;
          trackEvent("service_viewed", "/#services", service);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [service]);

  return ref;
}

function ServiceCard({ service }: { service: (typeof siteConfig.services)[number] }) {
  const ref = useServiceView(service.name);
  const Icon = service.slug.includes("storm")
    ? Wind
    : service.slug.includes("repair")
      ? Hammer
      : service.slug.includes("inspection")
        ? SearchCheck
        : House;

  return (
    <article
      ref={ref}
      className="card-lift flex h-full flex-col rounded-xl border border-border/80 bg-card p-6"
    >
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-copper text-primary-foreground">
        <Icon className="h-5 w-5" strokeWidth={2} />
      </span>
      <h3 className="display-md mt-5 text-[1.25rem]">{service.name}</h3>
      <p className="mt-3 text-[0.8125rem] leading-[1.7] text-muted-foreground">
        {service.description}
      </p>
      <p className="mt-4 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-copper">
        Typical range · {service.priceRange}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-6">
        <a
          href={`/services/${service.slug}`}
          className="btn-outline-copper !px-4 !py-2.5 text-[0.75rem]"
        >
          Service details <ArrowRight className="h-3.5 w-3.5" />
        </a>
        <a href="#estimate" className="link-quiet self-center text-[0.75rem] font-bold text-copper">
          Get a free quote
        </a>
      </div>
    </article>
  );
}

function Services() {
  return (
    <section id="services" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionLabel>What we do</SectionLabel>
        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="display-lg max-w-[20ch]">Fix it. Replace it. Or find the leak first.</h2>
          <p className="max-w-sm text-sm leading-[1.75] text-muted-foreground">
            Four services, one crew and one written price. No call center, no surprise line items.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {siteConfig.services.map((service) => (
            <ServiceCard key={service.slug} service={service} />
          ))}
        </div>
      </div>
    </section>
  );
}

const calculatorSteps = ["Project", "Material", "Roof size", "Stories & quote"] as const;

function CostCalculator() {
  const [step, setStep] = useState(0);
  const [project, setProject] = useState<"repair" | "replacement">("replacement");
  const [materialKey, setMaterialKey] = useState(
    siteConfig.calculator.materials[1]?.key ?? "architectural",
  );
  const [sqft, setSqft] = useState(1800);
  const [stories, setStories] = useState(siteConfig.calculator.storyMultipliers[0]?.value ?? 1);

  const material =
    siteConfig.calculator.materials.find((item) => item.key === materialKey) ??
    siteConfig.calculator.materials[0]!;
  const base =
    project === "repair"
      ? Math.max(siteConfig.calculator.repairMinimum, sqft * siteConfig.calculator.repairPerSqFt)
      : sqft * material.basePerSqFt * stories + sqft * siteConfig.calculator.tearOffPerSqFt;
  const low = Math.max(250, Math.round((base * 0.9) / 100) * 100);
  const high = Math.round((base * 1.18) / 100) * 100;
  const estimateRange = `${money(low)} – ${money(high)}`;

  useEffect(() => {
    if (step === 3) trackEvent("calculator_completed", "/#calculator", estimateRange);
  }, [step, estimateRange]);

  function next() {
    setStep((current) => Math.min(3, current + 1));
  }
  function back() {
    setStep((current) => Math.max(0, current - 1));
  }

  return (
    <section id="calculator" className="scroll-mt-20 border-y border-border/60 bg-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <SectionLabel>Instant roof cost calculator</SectionLabel>
          <h2 className="display-lg mt-4 max-w-[15ch]">
            A real range before anyone climbs a ladder.
          </h2>
          <p className="mt-5 max-w-md text-sm leading-[1.75] text-muted-foreground">
            Pick the job, material and approximate roof size. The number updates as you go, then you
            can lock it in with your contact details. Final price depends on decking, access and
            what the inspection finds — this is the honest starting range.
          </p>
          <ul className="mt-7 space-y-2.5 text-[0.8125rem]">
            {[
              "No signup wall and no credit check",
              "Based on current material and labor rates",
              "A written fixed quote follows the inspection",
            ].map((line) => (
              <li key={line} className="flex gap-2.5">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-copper" strokeWidth={2.5} />
                <span className="text-foreground/80">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_24px_60px_-46px_oklch(0.21_0.058_27/55%)] sm:p-7">
          <ol className="grid grid-cols-4 gap-2">
            {calculatorSteps.map((label, index) => (
              <li key={label} className="min-w-0">
                <div className={`h-1 rounded-full ${index <= step ? "bg-copper" : "bg-border"}`} />
                <p
                  className={`mt-2 truncate text-[0.5625rem] font-bold uppercase tracking-[0.08em] ${index === step ? "text-copper" : "text-muted-foreground"}`}
                >
                  {label}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-6 min-h-[15rem]">
            {step === 0 ? (
              <div>
                <h3 className="text-[1rem] font-bold">What are we looking at?</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      key: "repair" as const,
                      label: "Repair / leak",
                      copy: "Stop water, fix flashing or replace damaged sections.",
                    },
                    {
                      key: "replacement" as const,
                      label: "Full replacement",
                      copy: "Tear-off and a complete new roof system.",
                    },
                  ].map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setProject(option.key)}
                      className={`rounded-xl border p-4 text-left transition ${project === option.key ? "border-copper bg-copper-soft/50 ring-1 ring-copper/20" : "border-border bg-background hover:border-copper/50"}`}
                    >
                      <span className="block text-[0.875rem] font-bold">{option.label}</span>
                      <span className="mt-1 block text-[0.75rem] leading-relaxed text-muted-foreground">
                        {option.copy}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div>
                <h3 className="text-[1rem] font-bold">Roof material</h3>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {siteConfig.calculator.materials.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setMaterialKey(item.key)}
                      className={`rounded-xl border p-3.5 text-left transition ${materialKey === item.key ? "border-copper bg-copper-soft/50 ring-1 ring-copper/20" : "border-border bg-background hover:border-copper/50"}`}
                    >
                      <span className="flex items-center justify-between gap-2 text-[0.8125rem] font-bold">
                        {item.label}
                        <span className="numeral text-[0.6875rem] text-copper">
                          ${item.basePerSqFt.toFixed(2)}/sq ft
                        </span>
                      </span>
                      <span className="mt-1 block text-[0.6875rem] leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-[1rem] font-bold">Approximate roof size</h3>
                  <span className="numeral text-[1.125rem] font-bold text-copper">
                    {sqft.toLocaleString("en-US")} sq ft
                  </span>
                </div>
                <input
                  aria-label="Approximate roof square footage"
                  type="range"
                  min={500}
                  max={5000}
                  step={100}
                  value={sqft}
                  onChange={(event) => setSqft(Number(event.target.value))}
                  className="mt-8 w-full accent-[var(--copper)]"
                />
                <div className="mt-2 flex justify-between text-[0.625rem] text-muted-foreground">
                  <span>500</span>
                  <span>5,000 sq ft</span>
                </div>
                <p className="mt-5 rounded-lg bg-cream px-3.5 py-2.5 text-[0.75rem] leading-relaxed text-muted-foreground">
                  Not sure? A typical single-family roof is 1,500–2,500 sq ft of roof surface. The
                  inspection confirms the exact measurement.
                </p>
              </div>
            ) : null}

            {step === 3 ? (
              <div>
                <h3 className="text-[1rem] font-bold">How many stories?</h3>
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  {siteConfig.calculator.storyMultipliers.map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => setStories(option.value)}
                      className={`rounded-xl border px-3 py-3 text-[0.75rem] font-bold transition ${stories === option.value ? "border-copper bg-copper-soft/50 ring-1 ring-copper/20" : "border-border bg-background hover:border-copper/50"}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="mt-5 rounded-xl border border-copper/30 bg-copper-soft/40 p-4">
                  <p className="text-[0.625rem] font-extrabold uppercase tracking-[0.13em] text-copper">
                    Your instant range
                  </p>
                  <p className="numeral mt-1 text-[1.75rem] font-semibold leading-none text-foreground">
                    {estimateRange}
                  </p>
                  <p className="mt-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
                    {project === "repair" ? "Repair" : "Replacement"} · {material.label} ·{" "}
                    {sqft.toLocaleString("en-US")} sq ft
                  </p>
                </div>
                <div className="mt-5">
                  <QuoteForm
                    source="cost-calculator"
                    page="/#calculator"
                    initialService={project === "repair" ? "Roof Repair" : "Roof Replacement"}
                    initialEstimate={estimateRange}
                    compact
                  />
                </div>
              </div>
            ) : null}
          </div>

          {step < 3 ? (
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              <button
                type="button"
                onClick={back}
                disabled={step === 0}
                className="inline-flex items-center gap-1.5 text-[0.75rem] font-bold text-muted-foreground disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
              <button
                type="button"
                onClick={next}
                className="btn-copper !px-5 !py-2.5 text-[0.75rem]"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function BeforeAfterSection() {
  return (
    <section className="bg-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
        <div>
          <SectionLabel>Local project gallery</SectionLabel>
          <h2 className="display-lg mt-4 max-w-[16ch]">Drag the line. See the difference.</h2>
          <p className="mt-5 max-w-md text-sm leading-[1.75] text-muted-foreground">
            Real neighborhood roofs, real material specs. The after side is what a finished tear-off
            looks like when the decking, ventilation and cleanup are part of the job.
          </p>
          <a href="#estimate" className="btn-outline-copper mt-7">
            Get my roof in the gallery <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
        <BeforeAfterSlider />
      </div>
    </section>
  );
}

const STORM_STEPS = [
  {
    icon: Phone,
    title: "Call the 24/7 line",
    body: "Tell us where the water is coming in. We advise on temporary protection and schedule the earliest inspection.",
  },
  {
    icon: SearchCheck,
    title: "Photo-document the damage",
    body: "We photograph every slope, test square, flashing and impact mark, then give you a written damage report.",
  },
  {
    icon: FileText,
    title: "Meet the adjuster",
    body: "We walk the roof with your insurance adjuster so the scope matches the damage, not a drive-by estimate.",
  },
  {
    icon: Hammer,
    title: "Restore the roof",
    body: "Once the claim is approved, one crew handles tear-off, installation, cleanup and the final warranty packet.",
  },
];

function StormGuide() {
  return (
    <section id="storm" className="scroll-mt-20 bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionLabel tone="dark">Storm damage & insurance claims</SectionLabel>
        <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="display-lg max-w-[19ch] text-paper">
            A leak is urgent. The claim does not have to be chaotic.
          </h2>
          <p className="max-w-sm text-sm leading-[1.75] text-paper/75">
            Four steps from the first phone call to a finished roof — with the photos and paperwork
            your insurer actually needs.
          </p>
        </div>
        <ol className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {STORM_STEPS.map((step, index) => (
            <li key={step.title} className="rounded-xl border border-paper/18 bg-paper/[0.04] p-5">
              <div className="flex items-center justify-between gap-3">
                <step.icon className="h-5 w-5 text-copper-glow" />
                <span className="numeral text-[0.75rem] font-bold text-paper/45">0{index + 1}</span>
              </div>
              <h3 className="mt-4 text-[0.9375rem] font-bold text-paper">{step.title}</h3>
              <p className="mt-2 text-[0.75rem] leading-[1.7] text-paper/70">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <a
            href={`tel:${siteConfig.company.phoneHref}`}
            onClick={() => trackCall("storm_guide")}
            className="btn-copper"
          >
            <Phone className="h-3.5 w-3.5" /> Schedule a free storm inspection
          </a>
          <a
            href="/services/storm-damage-emergency-leak"
            className="link-quiet text-[0.8125rem] font-semibold text-paper/80 hover:text-paper"
          >
            Read the full storm guide →
          </a>
        </div>
      </div>
    </section>
  );
}

function Areas() {
  return (
    <section id="areas" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionLabel>Service areas</SectionLabel>
        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="display-lg max-w-[20ch]">Local roofs, local weather, local crews.</h2>
          <p className="max-w-sm text-sm leading-[1.75] text-muted-foreground">
            We work out of {siteConfig.company.city} and cover the surrounding communities. Pick
            your city for climate notes, permit details and recent work nearby.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {siteConfig.serviceAreas.map((area) => (
            <a
              key={area.slug}
              href={`/areas/${area.slug}`}
              className="card-lift group rounded-xl border border-border/80 bg-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[1rem] font-bold">{area.city}</h3>
                  <p className="mt-1 text-[0.6875rem] text-muted-foreground">
                    {area.zips.slice(0, 3).join(" · ")}
                  </p>
                </div>
                <MapPin className="h-4 w-4 shrink-0 text-copper" />
              </div>
              <p className="mt-3 text-[0.75rem] leading-[1.7] text-muted-foreground">
                {area.climate}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[0.6875rem] font-bold text-copper">
                See local page{" "}
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function Reviews() {
  return (
    <section id="reviews" className="scroll-mt-20 border-y border-border/60 bg-cream">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionLabel>Homeowner reviews</SectionLabel>
        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <StarRow />
              <span className="text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-copper">
                {siteConfig.company.rating} average ·{" "}
                {siteConfig.company.reviewCount.toLocaleString("en-US")}+ reviews
              </span>
            </div>
            <h2 className="display-lg mt-4 max-w-[22ch]">
              The kind of reviews that come from showing up.
            </h2>
          </div>
          <a
            href="#estimate"
            className="link-quiet inline-flex items-center gap-2 text-[0.8125rem] font-bold text-copper"
          >
            Join them — free estimate <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {siteConfig.reviews.map((review) => (
            <figure
              key={`${review.name}-${review.city}`}
              className="rounded-xl border border-border/70 bg-card p-6"
            >
              <StarRow />
              <blockquote className="mt-4 font-display text-[1.0625rem] leading-[1.65] text-foreground/85">
                “{review.quote}”
              </blockquote>
              <figcaption className="mt-5 border-t border-border/70 pt-4">
                <p className="text-[0.8125rem] font-bold">
                  {review.name}{" "}
                  <span className="font-medium text-muted-foreground">· {review.city}</span>
                </p>
                <p className="mt-1 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-copper">
                  {review.service}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function WaysToPay() {
  const providers = configuredPaymentProviders();

  return (
    <section id="payments" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start lg:gap-14">
          <div>
            <SectionLabel>Ways to pay</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[16ch]">Pay the way that fits your household.</h2>
            <p className="mt-4 max-w-md text-[0.875rem] leading-[1.75] text-muted-foreground">
              Deposits and final balances can be handled online, by bank transfer, or in person.
              Every invoice shows the exact routes available for that job, and the written quote
              always comes before any payment.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href="#estimate" className="btn-copper">
                Get free estimate <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={`tel:${siteConfig.company.phoneHref}`}
                onClick={() => trackCall("payments")}
                className="btn-outline-copper"
              >
                <Phone className="h-3.5 w-3.5" /> Ask about financing
              </a>
            </div>
            <p className="mt-3 text-[0.625rem] leading-relaxed text-muted-foreground">
              Financing is subject to lender approval. We never ask for card details by text or
              email.
            </p>
          </div>

          {providers.length > 0 ? (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {providers.map((provider) => (
                <li key={provider.key} className="rounded-xl border border-border/80 bg-card p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[0.8125rem] font-bold">{provider.name}</p>
                    <span className="text-[0.5625rem] font-bold uppercase tracking-[0.1em] text-copper">
                      {provider.kind === "financing"
                        ? "Financing"
                        : provider.kind === "offline"
                          ? "Bank / in person"
                          : "Online"}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.6875rem] leading-relaxed text-muted-foreground">
                    {provider.description}
                  </p>
                  <p className="mt-1.5 text-[0.625rem] font-semibold text-foreground/75">
                    {provider.methods.join(" · ")}
                  </p>
                  {provider.url ? (
                    <a
                      href={provider.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[0.6875rem] font-bold text-copper hover:underline"
                    >
                      Open <ArrowRight className="h-3 w-3" />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card px-6 py-8">
              <p className="text-[0.875rem] font-bold">
                Payment is arranged with your project manager.
              </p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                Call {siteConfig.company.phoneDisplay} and we will confirm the accepted methods
                before work begins.
              </p>
            </div>
          )}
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
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
          <div>
            <SectionLabel>Straight answers</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[16ch]">
              Questions before anyone climbs a ladder.
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-[1.75] text-muted-foreground">
              Price, warranty, storms and scheduling — the things homeowners want settled before
              they book. If yours is not here, call and ask a project manager directly.
            </p>
            <a
              href={`tel:${siteConfig.company.phoneHref}`}
              onClick={() => trackCall("faq")}
              className="mt-6 inline-flex items-center gap-2 text-[0.9375rem] font-bold text-copper"
            >
              <Phone className="h-4 w-4" /> {siteConfig.company.phoneDisplay}
            </a>
          </div>
          <div className="rounded-xl border border-border/80 bg-card px-6">
            {siteConfig.faqs.map((item) => (
              <details
                key={item.question}
                className="group border-b border-border/80 last:border-b-0"
              >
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

function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <Hero />
        <Services />
        <CostCalculator />
        <BeforeAfterSection />
        <StormGuide />
        <Areas />
        <Reviews />
        <WaysToPay />
        <Faq />
      </main>
      <SiteFooter />
      <MobileCtaBar />
    </div>
  );
}
