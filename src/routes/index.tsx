import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  CreditCard,
  Facebook,
  FileText,
  Hammer,
  House,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Music2,
  Phone,
  Plus,
  SearchCheck,
  Star,
  Twitter,
  Youtube,
} from "lucide-react";
import heroRoof from "@/assets/hero-roof.jpg";
import { BrandLockup } from "@/components/brand";
import { SiteHeader } from "@/components/site-header";
import { newEventId, trackWhenReady, trackWhop, WHOP_EVENTS } from "@/lib/whop-track";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: "Vanguard Roofing | Roof Repair, Replacement & Inspections",
      },
      {
        name: "description",
        content:
          "Vanguard Roofing repairs, replaces and inspects roofs around Springfield — flat-rate storm repairs, full tear-offs, and a $149 photo inspection. Family-run since 2004.",
      },
      {
        property: "og:title",
        content: "Vanguard Roofing | We Guard the Roof. You Make the Memories.",
      },
      {
        property: "og:description",
        content:
          "Roof repair, roof replacement and $149 inspections for greater Springfield. Flat-rate storm work, full tear-offs, written quotes. Family-run since 2004.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

/* ------------------------------ small bits ----------------------------- */

function SectionLabel({
  children,
  tone = "light",
}: {
  children: React.ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <p
      className={`eyebrow flex items-center gap-3 ${
        tone === "dark" ? "text-ember/90" : "text-copper"
      }`}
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
    <div className="flex gap-1" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="h-3.5 w-3.5 fill-copper text-copper" />
      ))}
    </div>
  );
}

/* -------------------------------- nav ---------------------------------- */

/* -------------------------------- hero --------------------------------- */

const STATS = [
  { label: "Roofs completed", sub: "Repairs & full re-roofs", value: "4,750+" },
  { label: "Customer rating", sub: "From 1,100+ local reviews", value: "4.8 ★" },
  { label: "Roof warranty", sub: "Transfers to new owners", value: "25 yr" },
];

function Hero() {
  return (
    <section className="grain grain-invert relative overflow-hidden bg-ink text-paper">
      <img
        src={heroRoof}
        alt=""
        width={1920}
        height={1088}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/88 to-ink/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-ink/35" />
      <div className="absolute inset-0 bg-copper/10 mix-blend-overlay" />
      {/* Dark mode deepens the photograph toward the black-maroon page, so the
          sunset is a texture behind the brand ink rather than the colour of the
          whole screen. */}
      <div className="absolute inset-0 hidden bg-ink/65 dark:block" />

      {/* Tight top rhythm on purpose: the estimate button has to sit inside the
          first screen on a laptop with browser chrome, not below the fold. The
          top padding is deliberately lighter than the bottom so the badge, the
          punchline, the copy and the CTA all ride ~64–72 px higher than the old
          airy hero without any element overlapping the one above it. */}
      <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-14 lg:pb-20 lg:pt-10">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-paper/28 bg-paper/[0.04] px-3.5 py-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-ember/90">
            <BadgeCheck className="h-3.5 w-3.5" />
            Fully Licensed &amp; Bonded · VR-517039
          </span>

          <h1 className="display-xl mt-3 max-w-[16ch] text-paper">
            We Guard the Roof. <em className="italic text-ember">You Make the Memories.</em>
          </h1>

          <p className="mt-4 max-w-md text-[0.9375rem] leading-[1.75] text-paper/70">
            We repair, replace and inspect roofs around Springfield — storm damage closed fast,
            tear-offs done right, and a photo report before you commit.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#planner" className="btn-copper">
              Request an estimate
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a href="/pay/inspection" className="btn-ghost-dark">
              Book a $149 inspection
            </a>
          </div>
          <p className="mt-5 text-[0.8125rem] text-paper/72">
            Prefer to call?{" "}
            <a href="tel:5550100199" className="numeral font-bold text-paper/90">
              (555) 010-0199
            </a>{" "}
            · Mon–Sat, 7:30am–6:30pm
          </p>
        </div>

        {/* The stat card rides high beside the punchline: relative top/pull so
            the offsets never change the section height. */}
        <dl className="divide-y divide-paper/18 rounded-xl border border-paper/26 bg-paper/[0.03] p-8 backdrop-blur-sm lg:relative lg:-top-[83px] lg:right-[19px]">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="flex items-baseline justify-between gap-6 py-5 first:pt-0 last:pb-0"
            >
              <div>
                <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-paper/72">
                  {stat.label}
                </dt>
                <dd className="mt-1.5 text-xs text-paper/75">{stat.sub}</dd>
              </div>
              <dd className="numeral whitespace-nowrap text-[1.625rem] font-semibold text-paper">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ------------------------------ solutions ------------------------------ */

/**
 * The three services, in the same order the cards read: fix it, replace it,
 * inspect it. Every CTA is a real, payable next step.
 */
const SOLUTIONS = [
  {
    icon: Hammer,
    title: "Roof Repair",
    body: "A stain creeping across the ceiling, shingles lifted by wind, or flashing that has given up. We trace the leak to the point it actually enters, close it properly and warrant the repair in writing.",
    points: [
      "Emergency tarping, usually the same day",
      "Flashing, ridge, vent and valley repairs",
      "Hail and wind damage documented for claims",
    ],
    cta: "Book flat-rate repair — $2,500",
    href: "/pay/flat-rate",
  },
  {
    icon: House,
    title: "Roof Replacement",
    body: "Tear-off, fresh underlayment and any decking that has gone soft, then architectural shingles or standing-seam metal. One crew from the first rip to the final sweep.",
    points: [
      "Manufacturer warranty up to 50 years",
      "Dumpster, haul-away and magnet sweep included",
      "Insurance paperwork handled end to end",
    ],
    cta: "Pay deposit — $500",
    href: "/pay/deposit",
  },
  {
    icon: SearchCheck,
    title: "Roof Inspection",
    body: "A $149 walk of the roof, attic and gutters with dated photos of every problem and a fixed price to put it right. The fee comes back to you the day you hire us.",
    points: [
      "Photo report within one business day",
      "Itemised, fixed-price repair options",
      "$149 credited against the work",
    ],
    cta: "Book inspection — $149",
    href: "/pay/inspection",
  },
] as const;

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
          trackWhenReady(WHOP_EVENTS.serviceViewed, {
            event_id: newEventId("svc"),
            service,
          });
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

function SolutionCard({ solution }: { solution: (typeof SOLUTIONS)[number] }) {
  const ref = useServiceView(solution.title);

  return (
    <article
      ref={ref}
      className="card-lift flex h-full flex-col rounded-xl border border-border/80 bg-card p-8"
    >
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-copper text-primary-foreground ring-1 ring-inset ring-paper/20">
        <solution.icon className="h-5 w-5" strokeWidth={2} />
      </span>

      <h3 className="display-md mt-6 text-[1.375rem]">{solution.title}</h3>
      <p className="mt-3 text-sm leading-[1.7] text-muted-foreground">{solution.body}</p>

      <ul className="mt-6 space-y-2.5 text-[0.8125rem]">
        {solution.points.map((point) => (
          <li key={point} className="flex gap-2.5">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-copper" strokeWidth={2.5} />
            <span className="leading-[1.6] text-foreground/80">{point}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-8">
        <a
          href={solution.href}
          className="btn-copper w-full"
          onClick={() =>
            trackWhop(WHOP_EVENTS.serviceViewed, {
              event_id: newEventId("svc"),
              service: solution.title,
              intent: "cta",
            })
          }
        >
          {solution.cta}
        </a>
      </div>
    </article>
  );
}

function Solutions() {
  return (
    <section id="solutions" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-28">
        <SectionLabel>What We Do</SectionLabel>
        <h2 className="display-lg mt-4 max-w-[20ch]">Fix it, replace it, or check it first.</h2>
        <p className="mt-5 max-w-lg text-sm leading-[1.75] text-muted-foreground">
          Flat-rate repairs, full tear-offs, and a $149 photo inspection — each quoted in writing
          and run by the crew that will actually be on your roof.
        </p>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {SOLUTIONS.map((s) => (
            <SolutionCard key={s.title} solution={s} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- testimonials ---------------------------- */

const TESTIMONIALS = [
  {
    quote:
      "Hail wrecked our old shingles in April. Vanguard met our insurance adjuster, found damage he had missed, and the claim paid for almost the whole new roof.",
    name: "Dana R.",
    city: "Springfield",
    service: "Roof Replacement",
  },
  {
    quote:
      "We picked the charcoal metal panels and the house looks brand new. Our July power bill went down, and the crew left the yard spotless.",
    name: "Marcus T.",
    city: "Shelbyville",
    service: "Roof Replacement",
  },
  {
    quote:
      "The $149 inspection paid for itself. They photographed a leak I could not even find, quoted a fixed price to fix it, and credited the fee when we booked the work.",
    name: "Priya K.",
    city: "Capital City",
    service: "Roof Inspection",
  },
  {
    quote:
      "They gave us a clear price up front and finished the whole roof in two days. No surprises, no mess.",
    name: "Tom W.",
    city: "Waverly Hills",
    service: "Roof Replacement",
  },
  {
    quote:
      "A branch fell on our roof at 9 pm. They tarped it the same night and handled the insurance paperwork for us.",
    name: "Ellen S.",
    city: "Cypress Creek",
    service: "Roof Repair",
  },
  {
    quote:
      "Friendly crew, fair price, and they cleaned up everything afterwards. Our roof looks great and we'd hire them again.",
    name: "Raj P.",
    city: "Brockway",
    service: "Roof Replacement",
  },
];

function ReviewCard({ t, hidden }: { t: (typeof TESTIMONIALS)[number]; hidden?: boolean }) {
  return (
    <figure
      aria-hidden={hidden || undefined}
      className="flex w-[19rem] shrink-0 flex-col rounded-xl border border-border/70 bg-card p-7 sm:w-[23rem]"
    >
      <StarRow />
      <blockquote className="mt-5 font-display text-[1.0625rem] leading-[1.6] text-foreground/85">
        “{t.quote}”
      </blockquote>
      <figcaption className="mt-auto pt-6">
        <p className="text-[0.8125rem] font-bold">
          {t.name} <span className="font-medium text-muted-foreground">· {t.city}</span>
        </p>
        <p className="mt-1 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-copper-soft-foreground">
          {t.service}
        </p>
      </figcaption>
    </figure>
  );
}

function ClientStories() {
  return (
    <section id="stories" className="scroll-mt-20 border-y border-border/60 bg-cream pb-24">
      <div className="mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-28">
        <SectionLabel>Reviews</SectionLabel>
        <div className="mt-5 flex items-center gap-3">
          <StarRow />
          <span className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-copper">
            4.8 average · 1,100+ reviews
          </span>
        </div>
        <h2 className="display-lg mt-4 max-w-[24ch]">
          Rated 4.8 out of 5 by 1,100+ local homeowners.
        </h2>
      </div>

      <div className="mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]">
        <div className="marquee-track">
          <div className="flex shrink-0 gap-5 pr-5">
            {TESTIMONIALS.map((t) => (
              <ReviewCard key={t.name} t={t} />
            ))}
          </div>
          <div className="flex shrink-0 gap-5 pr-5">
            {TESTIMONIALS.map((t) => (
              <ReviewCard key={`dup-${t.name}`} t={t} hidden />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- coverage ------------------------------ */

const COMMUNITIES = [
  "Springfield",
  "Shelbyville",
  "Capital City",
  "Ogdenville",
  "North Haverbrook",
  "Waverly Hills",
  "Cypress Creek",
  "Brockway",
];

function Coverage() {
  const stats = [
    { label: "Service radius", value: "56", unit: "mi" },
    { label: "Communities", value: "8", unit: "" },
    { label: "Booking lead", value: "3", unit: "days" },
  ];

  return (
    <section id="coverage" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-28">
        <div className="grid gap-14 border-t border-border/70 pt-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
          <div>
            <SectionLabel>Proudly Serving Springfield</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[18ch]">Local crews, never outsourced</h2>
            <p className="mt-6 max-w-md text-sm leading-[1.75] text-muted-foreground">
              Our crews work out of our own yard at 1175 Ridgeview Pkwy, Springfield, and we cover
              homes up to 60 miles away. Most inspections are booked within 3 days, and most
              installs start within 10 business days.
            </p>

            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-border/70 pt-7">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    {s.label}
                  </dt>
                  <dd className="mt-2 flex items-baseline gap-1">
                    <span className="numeral text-[2rem] font-semibold leading-none">
                      {s.value}
                    </span>
                    {s.unit ? (
                      <span className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-copper">
                        {s.unit}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>

            <a
              href="#planner"
              className="link-quiet group mt-10 inline-flex items-center gap-2 text-[0.8125rem] font-bold text-copper transition-colors hover:text-copper-hover"
            >
              Check My Address
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>

          <ul className="grid grid-cols-1 content-start gap-x-12 sm:grid-cols-2 sm:[&>li:nth-child(-n+2)]:border-t sm:[&>li:nth-child(-n+2)]:border-border/70">
            {COMMUNITIES.map((c, i) => (
              <li key={c} className="flex items-baseline gap-4 border-b border-border/70 py-4">
                <span className="numeral text-[0.6875rem] font-bold text-copper">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[1.0625rem] font-semibold tracking-[-0.01em]">{c}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- payment plans --------------------------- */

const PAYMENT_PROVIDERS = ["Klarna", "Affirm", "Afterpay", "Splitit", "Sunbit"];

function PaymentPlans() {
  return (
    <section id="payment" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 sm:pb-28">
        <div className="grain grain-invert relative grid items-center gap-10 overflow-hidden rounded-2xl bg-ink p-8 text-paper ring-1 ring-inset ring-paper/10 sm:p-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:p-14">
          <div className="relative">
            <SectionLabel tone="dark">Monthly Payments</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[16ch] text-paper">
              Get a new roof now, pay monthly
            </h2>
            <p className="mt-5 max-w-md text-sm leading-[1.75] text-paper/80">
              Split the cost of any repair or new roof into smaller monthly payments — from 3 to 36
              months for homeowners who qualify. One simple checkout, no extra paperwork.
            </p>
            <ul className="mt-8 flex flex-wrap gap-2">
              {PAYMENT_PROVIDERS.map((p) => (
                <li
                  key={p}
                  className="rounded-full border border-paper/28 px-3.5 py-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-paper/70"
                >
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative rounded-xl bg-card p-8 text-foreground sm:p-9">
            <SectionLabel>Project Deposit</SectionLabel>
            <p className="mt-4 flex items-baseline gap-1.5">
              <span className="font-display text-xl font-normal text-copper">$</span>
              <span className="numeral font-display text-[3.75rem] font-medium leading-[0.9]">
                500
              </span>
              <span className="ml-1 text-[0.8125rem] font-medium text-muted-foreground">
                deposit
              </span>
            </p>
            <p className="mt-5 border-t border-border/70 pt-5 text-sm leading-[1.7] text-muted-foreground">
              Credited 100% to your final invoice. Your card stays on file, and the balance can go
              on a monthly plan.
            </p>
            <a href="/pay/deposit" className="btn-copper mt-7 w-full">
              Pay deposit — $500
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <p className="mt-3.5 text-center text-[0.75rem] leading-relaxed text-muted-foreground">
              Storm damage instead?{" "}
              <a
                href="/pay/flat-rate"
                className="link-quiet font-bold text-copper transition-colors hover:text-copper-hover"
              >
                $2,500 flat-rate repair
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- process ------------------------------- */

const PROCESS_STEPS = [
  {
    n: "01",
    icon: FileText,
    title: "Inspection & Quote",
    body: "Book a $149 inspection to get a complete photo report and fixed estimate. This fee is fully credited back if you hire us.",
  },
  {
    n: "02",
    icon: CreditCard,
    title: "Secure Deposit & Card-on-File",
    body: "Pay your $500 project deposit. Your payment method is saved securely on file, so nothing ever needs to be retyped.",
  },
  {
    n: "03",
    icon: BadgeCheck,
    title: "Final Invoice & Settlement",
    body: "We send your final invoice after the job is complete, allowing you to pay with one click or via secure email link.",
  },
];

function Process() {
  return (
    <section id="process" className="scroll-mt-20 bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-28">
        <SectionLabel tone="dark">Invoicing</SectionLabel>
        <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className="display-lg max-w-[20ch] text-paper">How Invoicing Works</h2>
          <p className="max-w-sm text-sm leading-[1.75] text-paper/75">
            Three steps, no surprises in between. You always know what has been paid, what is left,
            and what the final number is.
          </p>
        </div>

        <ol className="mt-14 grid gap-x-12 gap-y-10 lg:grid-cols-3">
          {PROCESS_STEPS.map((step) => (
            <li key={step.n} className="border-t border-paper/20 pt-7">
              <div className="flex items-start gap-5">
                <span className="numeral shrink-0 text-[2.25rem] font-semibold leading-none text-copper-glow">
                  {step.n}
                </span>
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2.5 font-sans text-[1.0625rem] font-bold leading-snug tracking-normal text-paper lg:min-h-[2.95rem]">
                    <step.icon
                      className="h-4 w-4 shrink-0 text-copper-glow"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[0.875rem] leading-[1.7] text-paper/75">{step.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-14 flex flex-wrap items-center gap-4">
          <a href="/pay/deposit" className="btn-copper">
            Reserve with a $500 deposit
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
          <a
            href="#planner"
            className="link-quiet text-[0.8125rem] font-semibold text-paper/80 transition-colors hover:text-paper"
          >
            Or get a free estimate first
          </a>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- planner ------------------------------- */

const SOLUTION_OPTIONS = [
  "Not sure yet — help me decide",
  "Roof Repair",
  "Roof Replacement",
  "Roof Inspection",
  "Gutters & Ventilation",
  "Commercial Roofs",
];

type PlannerState = "idle" | "sending" | "done" | "error";

function Planner() {
  const [state, setState] = useState<PlannerState>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const solution = String(data.get("solution") ?? "");

    const leadEventId = newEventId("lead");

    const payload = {
      name: String(data.get("name") ?? ""),
      phone: String(data.get("phone") ?? ""),
      email: String(data.get("email") ?? ""),
      address: String(data.get("address") ?? ""),
      solution,
      notes: String(data.get("notes") ?? ""),
      referrer: typeof window === "undefined" ? "" : window.location.href,
      eventId: leadEventId,
    };

    setState("sending");
    setError(null);

    try {
      const response = await fetch("/api/whop/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "We couldn't submit that just now.");
      }

      trackWhop("lead", {
        event_id: leadEventId,
        name: payload.name,
        email: payload.email,
        ...(payload.phone ? { phone: payload.phone } : {}),
        service: solution || "Not sure yet — help me decide",
      });
      trackWhop(WHOP_EVENTS.estimateRequested, {
        event_id: newEventId("est"),
        service: solution || "Not sure yet — help me decide",
      });

      form.reset();
      setState("done");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
      setState("error");
    }
  }

  return (
    <section id="planner" className="scroll-mt-20 border-t border-border/70 bg-background">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 sm:py-28 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <SectionLabel>Get Your Free Plan</SectionLabel>
          <h2 className="display-lg mt-4 max-w-[18ch]">
            Tell us about your roof — we'll send you a plan.
          </h2>
          <p className="mt-6 max-w-md text-sm leading-[1.75] text-muted-foreground">
            A Vanguard advisor looks at your home from satellite images and sends you a plan with
            materials, timing, and pricing. Want to talk first? Call{" "}
            <a href="tel:5550100199" className="numeral font-bold text-copper">
              (555) 010-0199
            </a>{" "}
            any time Mon–Sat, 7:30am–6:30pm.
          </p>
          <p className="mt-4 max-w-md text-sm leading-[1.75] text-muted-foreground">
            Seeing hail dents, loose panels, or a water stain on your ceiling? Pick "Roof Repair"
            and we'll put you first in line.
          </p>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-8">
          {state === "done" ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center py-14 text-center"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-copper-soft text-copper-soft-foreground ring-1 ring-inset ring-copper/15">
                <Check className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <h3 className="display-md mt-6">Estimate request sent</h3>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setState("idle");
                }}
                className="link-quiet mt-6 text-[0.8125rem] font-semibold text-copper transition-colors hover:text-copper-hover"
              >
                Start a new request
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="grid gap-1.5 text-[0.8125rem] font-semibold">
                  Your name
                  <input required name="name" autoComplete="name" className="field" />
                </label>
                <label className="grid gap-1.5 text-[0.8125rem] font-semibold">
                  Mobile number
                  <input required name="phone" type="tel" autoComplete="tel" className="field" />
                </label>
                <label className="grid gap-1.5 text-[0.8125rem] font-semibold">
                  Email address
                  <input
                    required
                    name="email"
                    type="email"
                    autoComplete="email"
                    className="field"
                  />
                </label>
                <label className="grid gap-1.5 text-[0.8125rem] font-semibold">
                  Home address (for satellite measure)
                  <input required name="address" autoComplete="street-address" className="field" />
                </label>
              </div>

              <label className="grid gap-1.5 text-[0.8125rem] font-semibold">
                Which service do you need?
                <select name="solution" className="field">
                  {SOLUTION_OPTIONS.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-[0.8125rem] font-semibold">
                Anything we should know?
                <textarea
                  name="notes"
                  rows={4}
                  placeholder="Preferred colors, recent storm dates, HOA rules, target start month..."
                  className="field field-area"
                />
              </label>

              {state === "error" && error ? (
                <p
                  role="alert"
                  className="rounded-lg bg-destructive/8 px-4 py-3 text-[0.8125rem] font-semibold leading-relaxed text-destructive ring-1 ring-inset ring-destructive/20"
                >
                  {error} Call{" "}
                  <a href="tel:5550100199" className="underline">
                    (555) 010-0199
                  </a>{" "}
                  and we'll take it down by hand.
                </p>
              ) : null}

              <button
                type="submit"
                disabled={state === "sending"}
                className="btn-copper w-full !py-4 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {state === "sending" ? "Sending…" : "Build My Roof Plan"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
                Your personalized plan arrives within 4 business hours. We never sell or share your
                information.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- faq --------------------------------- */

/*
 * Four questions that survive the rest of the page: what a quote costs, how the
 * money is spread out, what happens after the crew leaves, and who answers when
 * the roof is leaking. Answers are concrete — numbers, terms, what is in writing
 * — because vagueness is what makes a homeowner hesitate.
 *
 * Native `<details>` rather than a JS accordion: it is keyboard-accessible,
 * works before hydration, and can be found by the browser's own find-in-page.
 */
const FAQS = [
  {
    q: "Do you give free estimates?",
    a: "Yes. A replacement quote costs nothing — we measure the roof, look at the decking and the attic, and put one fixed price in writing, with no deposit and no obligation to book. The $149 inspection is a different thing: a dated photo report on a roof you are not replacing yet, and the fee comes off the invoice if you hire us for the work.",
  },
  {
    q: "Can I pay monthly?",
    a: "Yes. A $500 deposit holds your spot in the schedule and is credited 100% to your final invoice; your card stays on file for the balance. At checkout the balance can go on a 3-to-36-month plan through Klarna, Affirm, Afterpay or Sunbit, if you qualify. Card details are handled by Whop — they never touch this site.",
  },
  {
    q: "What warranty do I get?",
    a: "A 25-year workmanship warranty on the installation that transfers to the next owner if you sell, plus the manufacturer's material warranty — up to 50 years depending on the shingle line you choose. Both come in writing with the final invoice, along with the photos of what went underneath.",
  },
  {
    q: "Do you work weekends and in storms?",
    a: "Installations run Monday to Saturday, 7:30am to 6:30pm. Leaks and storm damage are the exception: the storm line answers 24/7, we tarp the same night when the weather will not wait, and any emergency call-out is quoted before we start — never discovered on the invoice afterwards.",
  },
];

function Faq() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <section id="faq" className="scroll-mt-20 border-t border-border/70 bg-cream">
      <script
        type="application/ld+json"
        // Static, author-controlled content — no user input reaches this string.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionLabel>Straight Answers</SectionLabel>
            <h2 className="display-lg mt-4 max-w-[16ch]">The questions we hear before every job</h2>
            <p className="mt-6 max-w-sm text-sm leading-[1.75] text-muted-foreground">
              Quotes, payments, warranty, storm calls — the four things homeowners want settled
              before anyone climbs a ladder. If yours isn't here, ask a roofer directly.
            </p>

            <div className="mt-9 rounded-xl border border-border/80 bg-card p-6">
              <p className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-copper">
                Still deciding?
              </p>
              <p className="mt-2.5 text-sm leading-[1.7] text-muted-foreground">
                Call and you get a project manager, not a call center. No obligation, no pressure to
                book.
              </p>
              <a
                href="tel:5550100199"
                className="numeral mt-4 inline-flex items-center gap-2 text-[1.0625rem] font-bold text-foreground transition-colors hover:text-copper"
              >
                <Phone className="h-4 w-4 text-copper" />
                (555) 010-0199
              </a>
              <p className="mt-1.5 text-[0.75rem] text-muted-foreground">
                Mon–Sat, 7:30am–6:30pm · Storm line 24/7
              </p>
            </div>
          </div>

          {/* The card is a grid item, so it stretches to the height the left column
              sets. Four rows share that height evenly instead of stacking at the
              top and leaving a void under the last one. */}
          <div className="flex flex-col rounded-xl border border-border/80 bg-card px-6">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group flex flex-1 flex-col justify-center border-b border-border/80 last:border-b-0"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-4 marker:hidden [&::-webkit-details-marker]:hidden">
                  <span className="font-sans text-[0.9375rem] font-bold leading-snug text-foreground transition-colors group-hover:text-copper">
                    {item.q}
                  </span>
                  <Plus
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-copper transition-transform duration-300 group-open:rotate-45"
                    strokeWidth={2.5}
                  />
                </summary>
                <p className="pb-6 pr-8 text-[0.875rem] leading-[1.75] text-muted-foreground">
                  {item.a}
                </p>
              </details>
            ))}
            <p className="border-t border-border/80 py-5 text-[0.6875rem] leading-relaxed text-muted-foreground">
              Every answer is what we do on the job, not a sales script. Licensed &amp; bonded ·
              VR-517039.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- footer ------------------------------- */

const FOOTER_COLUMNS = [
  {
    heading: "What We Do",
    links: [
      "Roof Repair",
      "Roof Replacement",
      "Roof Inspection",
      "Gutters & Ventilation",
      "24/7 Emergency Help",
      "Commercial Roofs",
    ],
  },
  {
    heading: "Company",
    links: [
      "About Vanguard",
      "Meet the Crew",
      "Project Gallery",
      "Reviews",
      "Careers — We're Hiring",
      "Press & Media",
    ],
  },
  {
    heading: "Help",
    links: [
      "Monthly Payments",
      "Warranty Details",
      "Insurance Claim Guide",
      "Roof Care Tips",
      "Areas We Serve",
      "FAQs",
    ],
  },
];

const SOCIALS = [
  { icon: Facebook, label: "Facebook" },
  { icon: Instagram, label: "Instagram" },
  { icon: Youtube, label: "YouTube" },
  { icon: Linkedin, label: "LinkedIn" },
  { icon: Twitter, label: "X" },
  { icon: Music2, label: "TikTok" },
];

function Footer() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-16 sm:px-6 sm:pt-20">
        <div className="flex flex-col gap-4 rounded-xl border border-paper/26 p-7 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="display-md text-[1.25rem] text-paper">
              Get seasonal roof-care reminders
            </h3>
            <p className="mt-2 text-[0.8125rem] leading-relaxed text-paper/75">
              Four short emails a year with maintenance checklists, storm alerts, and member-only
              offers.
            </p>
          </div>
          {subscribed ? (
            <p className="flex items-center gap-2 text-[0.8125rem] font-bold text-ember">
              <Check className="h-4 w-4" /> You're on the list.
            </p>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setSubscribed(true);
              }}
            >
              <input
                required
                type="email"
                placeholder="you@email.com"
                aria-label="Email address"
                className="h-11 w-56 rounded-full border border-paper/32 bg-paper/[0.06] px-4 text-sm text-paper outline-none transition placeholder:text-paper/80 hover:border-paper/50 focus:border-ember/70 focus:bg-paper/[0.1] focus:ring-4 focus:ring-ember/10"
              />
              <button type="submit" className="btn-copper !px-6 !py-2.5">
                Subscribe
              </button>
            </form>
          )}
        </div>

        <div className="mt-14 grid gap-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <BrandLockup tone="paper" />
            </div>
            <p className="mt-4 max-w-xs text-[0.8125rem] leading-[1.7] text-paper/75">
              Locally owned roofing specialists protecting Springfield-area homes since 2004.
            </p>
            <ul className="mt-5 space-y-2.5 text-[0.8125rem] text-paper/80">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-ember/80" />
                <a
                  href="tel:5550100199"
                  className="numeral link-quiet transition-colors hover:text-ember"
                >
                  (555) 010-0199
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-ember/80" />
                <a
                  href="mailto:hello@vanguardroofing.example"
                  className="link-quiet transition-colors hover:text-ember"
                >
                  hello@vanguardroofing.example
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-ember/80" />
                1175 Ridgeview Pkwy, Springfield, USA
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-ember/80" />
                Mon–Sat, 7:30am–6:30pm · Storm line 24/7
              </li>
            </ul>
            <ul className="mt-6 flex gap-2">
              {SOCIALS.map((s) => (
                <li key={s.label}>
                  <a
                    href="#"
                    aria-label={s.label}
                    className="icon-btn flex h-9 w-9 items-center justify-center rounded-full border border-paper/28 text-paper/80 hover:border-copper hover:bg-copper hover:text-primary-foreground"
                  >
                    <s.icon className="h-3.5 w-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.heading} aria-label={col.heading}>
              <h4 className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-paper/75">
                {col.heading}
              </h4>
              <ul className="mt-4 space-y-2.5 text-[0.8125rem] text-paper/80">
                {col.links.map((link) => (
                  <li key={link}>
                    <a
                      href={link === "FAQs" ? "#faq" : "#"}
                      className="link-quiet transition-colors hover:text-ember"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-paper/20 pt-6 text-[0.6875rem] text-paper/72 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Vanguard Roofing LLC · Fully Licensed &amp; Bonded · License No. VR-517039</p>
          <ul className="flex gap-5">
            {["Privacy Policy", "Terms of Service", "Accessibility", "Sitemap"].map((l) => (
              <li key={l}>
                <a href="#" className="link-quiet transition-colors hover:text-ember">
                  {l}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

/* --------------------------------- page -------------------------------- */

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <Hero />
        <Solutions />
        <ClientStories />
        <Coverage />
        <PaymentPlans />
        <Process />
        <Planner />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
