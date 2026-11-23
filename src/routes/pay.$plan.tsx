import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { RoofingCheckout } from "@/components/roofing-checkout";
import { clientPlanId, isPlanKey, type PlanKey } from "@/lib/plans";

/**
 * Checkout entry points.
 *
 * `/pay/inspection`, `/pay/deposit` and `/pay/flat-rate` are the same page for
 * three products: a short editorial column on the left says what the buyer is
 * paying for, and Whop's checkout element sits on the right. The plan ids live in
 * `src/lib/plans.ts` so the browser and the plan Whop is asked to sell always
 * agree on what is being sold.
 *
 * All of the copy a buyer reads before paying — the headline, the price and the
 * four check marks — lives in `PLANS` below. Swap those strings to change the
 * page; no markup needs touching.
 *
 * Restart the dev server after editing `.env`: Vite 8 copies `process.env` over
 * the file on an in-process restart, so a newly added key can stay empty.
 */

type PlanDetails = {
  /** Headline above the price. */
  name: string;
  price: string;
  amount: number;
  /** Four check marks: what the buyer actually gets. */
  points: string[];
};

/**
 * The copy to change. Everything a buyer reads before paying lives here, so a
 * rewrite never touches the markup. Keep it about what the homeowner gets —
 * the roof, the date, the money back — not about how we do the work.
 */
const PLANS: Record<PlanKey, PlanDetails> = {
  inspection: {
    name: "Roof Inspection",
    price: "$149",
    amount: 149,
    points: [
      "A full walkover of the roof, seams, vents and gutters, with photos of every trouble spot",
      "A straight repair-or-replace answer, so you never pay for a roof you do not need",
      "Your findings in plain English the next business day, yours to keep even if you hire someone else",
      "The whole $149 comes off your invoice when you choose us for the work",
    ],
  },
  deposit: {
    name: "Project Deposit",
    price: "$500",
    amount: 500,
    points: [
      "Your start week locked in with the crew who will actually be on your roof",
      "100% credited to your final invoice — it is your money, not a service charge",
      "A written scope and material list you approve before anything is ordered",
      "The balance due only after the final walkthrough, once the cleanup passes your check",
    ],
  },
  "flat-rate": {
    name: "Storm Damage Flat Rate",
    price: "$2,500",
    amount: 2500,
    points: [
      "A fixed, all-in price before a single shingle comes off",
      "Same-day tarping and water damage stopped where it starts",
      "We meet your insurance adjuster and document every damaged area",
      "Debris hauled away, gutters cleared and your property left as we found it",
    ],
  },
};

const WHOP_ENVIRONMENT =
  import.meta.env["VITE_WHOP_ENVIRONMENT"] === "sandbox" ? "sandbox" : "production";

export const Route = createFileRoute("/pay/$plan")({
  head: () => ({
    meta: [{ title: "Secure checkout · Vanguard Roofing" }],
  }),
  component: PayPage,
});

function PayPage() {
  const { plan } = Route.useParams();
  const planKey = isPlanKey(plan) ? plan : undefined;
  const details = planKey ? PLANS[planKey] : undefined;
  const planId = planKey ? clientPlanId(planKey) : "";

  const [returnUrl, setReturnUrl] = useState("");

  useEffect(() => {
    setReturnUrl(`${window.location.origin}/pay/thanks`);
  }, []);

  if (!details || !planKey) {
    return (
      <Shell>
        <div className="mt-8 max-w-xl rounded-xl border border-border/80 bg-card p-8">
          <h1 className="display-md text-[1.5rem]">Unknown checkout</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            That plan doesn't exist. Choose an inspection, a project deposit or the storm flat rate.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/pay/inspection" className="btn-outline-copper !w-auto">
              Book an inspection — $149
            </a>
            <a href="/pay/deposit" className="btn-outline-copper !w-auto">
              Pay deposit — $500
            </a>
            <a href="/pay/flat-rate" className="btn-outline-copper !w-auto">
              Storm repair — $2,500
            </a>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mt-7 grid items-start gap-10 sm:mt-10 lg:grid-cols-[0.88fr_1fr] lg:gap-14">
        <div>
          <h1 className="display-lg">{details.name}</h1>
          <p className="numeral mt-2 font-display text-[2.75rem] font-medium leading-none text-copper sm:text-[3.25rem]">
            {details.price}
          </p>

          <ul className="mt-7 space-y-3.5">
            {details.points.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 text-[0.875rem] leading-[1.6] text-foreground/85"
              >
                <Check
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-copper"
                  strokeWidth={3}
                />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="checkout-card rounded-xl p-5 sm:p-7">
            {returnUrl ? (
              <RoofingCheckout
                planId={planId}
                planKey={planKey}
                planName={details.name}
                amount={details.amount}
                returnUrl={returnUrl}
                environment={WHOP_ENVIRONMENT}
              />
            ) : (
              <div className="space-y-3" aria-hidden="true">
                <div className="h-12 animate-pulse rounded-lg bg-muted" />
                <div className="h-12 animate-pulse rounded-lg bg-muted" />
                <div className="h-32 animate-pulse rounded-lg bg-muted" />
              </div>
            )}
          </div>

          <p className="mt-4 px-1 text-center text-[0.6875rem] leading-relaxed text-muted-foreground">
            Card details are handled by Whop. Orders are confirmed by Whop's
            <code className="mx-1">payment.succeeded</code>
            webhook, never by this page. Whop shows the equivalent in your local currency when it
            can convert; the plan itself is {details.price} USD.
            {WHOP_ENVIRONMENT === "sandbox" ? (
              <span className="mt-2 block font-bold text-copper">
                Sandbox mode — test cards only, no real money moves.
              </span>
            ) : null}
          </p>
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader base="/" />
      <main className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12">
        <Link
          to="/"
          className="link-quiet inline-flex items-center gap-1.5 text-[0.8125rem] font-bold text-copper transition-colors hover:text-copper-hover"
        >
          <span aria-hidden="true">←</span> Back to Vanguard Roofing
        </Link>
        {children}
      </main>
    </div>
  );
}
