import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Clock, Lock, ShieldCheck, Star } from "lucide-react";
import { InstantEstimator } from "@/components/instant-estimator";
import { MobileCtaBar, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { siteConfig } from "@/config/site.config";

export const Route = createFileRoute("/instant-quote")({
  head: () => ({
    meta: [
      {
        title: `Instant Roof Quote in Dallas, TX | ${siteConfig.company.name}`,
      },
      {
        name: "description",
        content:
          "Get an instant roof replacement range for your Dallas-area home in under a minute. Pick size, pitch and material, then unlock the itemized estimate and monthly financing.",
      },
      {
        property: "og:title",
        content: `Instant Roof Quote — ${siteConfig.company.name}`,
      },
      {
        property: "og:description",
        content:
          "A real planning range before anyone climbs the ladder. Itemized estimate, monthly financing and a free inspection.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${siteConfig.siteUrl}/instant-quote` }],
  }),
  component: InstantQuotePage,
});

function InstantQuotePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-ink text-paper">
          <div className="absolute inset-0 grid-slate opacity-60" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_16%_18%,oklch(0.625_0.205_42/22%),transparent_42%)]" />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-14 lg:pb-20 lg:pt-14">
            <div>
              <p className="eyebrow flex items-center gap-3 text-ember">
                <span aria-hidden="true" className="h-px w-7 bg-ember/50" />
                Dallas · Plano · Frisco · McKinney · Allen · Richardson
              </p>
              <h1 className="display-xl mt-4 max-w-[14ch] text-paper">
                Know the number before anyone climbs the ladder.
              </h1>
              <p className="mt-5 max-w-lg text-[0.9375rem] leading-[1.8] text-paper/75">
                Five quick choices produce a real planning range for your roof — size, pitch,
                material and reason. Add your details to unlock the itemized breakdown and monthly
                financing.
              </p>

              <div className="mt-7 grid gap-3 border-t border-paper/15 pt-6 sm:grid-cols-2">
                {[
                  { icon: Lock, text: "No credit check to see your range" },
                  { icon: Clock, text: "Under a minute, no signup wall" },
                  { icon: ShieldCheck, text: siteConfig.company.warranty },
                  {
                    icon: Star,
                    text: `${siteConfig.company.rating} ★ from ${siteConfig.company.reviewCount}+ local reviews`,
                  },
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

              <div className="mt-7 flex flex-wrap gap-2">
                <a
                  href={`tel:${siteConfig.company.phoneHref}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.375rem] border border-paper/30 px-4 py-2.5 text-[0.8125rem] font-bold text-paper transition hover:bg-paper/10"
                >
                  Call {siteConfig.company.phoneDisplay}
                </a>
                <a
                  href="/#gallery"
                  className="inline-flex min-h-11 items-center justify-center gap-2 px-1 py-2.5 text-[0.8125rem] font-bold text-paper/75 underline-offset-4 hover:text-paper hover:underline"
                >
                  See local projects <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <InstantEstimator id="instant-quote" />
          </div>
        </section>

        <section className="border-b border-border/70 bg-background">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-3">
            {[
              {
                title: "The range is real",
                body: "It is built from current North Texas material and labor rates, the same prices our crews buy at — not a lead-gen teaser.",
              },
              {
                title: "The inspection is free",
                body: "We measure the roof, check the decking and attic, and put one fixed price in writing. The planning range is yours to keep either way.",
              },
              {
                title: "No pressure, ever",
                body: "Checking financing does not affect your credit score. If the roof does not need replacing, we tell you what it does need.",
              },
            ].map((item) => (
              <div key={item.title} className="border-l-2 border-copper pl-4">
                <h2 className="flex items-center gap-2 font-display text-[1rem] font-extrabold">
                  <BadgeCheck className="h-4 w-4 text-copper" /> {item.title}
                </h2>
                <p className="mt-1.5 text-[0.8125rem] leading-[1.7] text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-cream">
          <div className="mx-auto max-w-3xl px-4 py-14 text-center sm:px-6">
            <p className="eyebrow text-copper">Straight answers</p>
            <h2 className="display-lg mt-3">What the estimate does and does not cover.</h2>
            <div className="mt-6 space-y-3 text-left">
              {[
                {
                  q: "Why is it a range and not one price?",
                  a: "Decking condition, access, ridge length and how much of the roof is actually damaged are only visible on site. The range narrows to a fixed price after the free inspection.",
                },
                {
                  q: "Does the monthly payment include everything?",
                  a: "It is an example payment on the low end of the range for the term and APR shown. Your lender's approval, taxes and any deposit determine the actual terms.",
                },
                {
                  q: "What if I have an active leak?",
                  a: "Call the 24/7 line first. Temporary protection starts at $295 and is credited toward the permanent repair. The estimator is for planning, not an emergency dispatch.",
                },
              ].map((item) => (
                <details key={item.q} className="group rounded-lg border border-border/80 bg-card">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-[0.875rem] font-bold marker:hidden [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="text-[1rem] leading-none text-copper transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="px-4 pb-4 text-[0.8125rem] leading-[1.75] text-muted-foreground">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <MobileCtaBar />
    </div>
  );
}
