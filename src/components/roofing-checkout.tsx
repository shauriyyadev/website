import { useEffect, useMemo, useState } from "react";
import { Checkout, CheckoutElement, WhopElements } from "@whop/elements-react";
import type { Appearance } from "@whop/elements-react";
import { loadWhop } from "@whop/elements";
import { Phone } from "lucide-react";
import { newEventId, trackWhenReady, WHOP_EVENTS } from "@/lib/whop-track";

/**
 * In-page checkout, built on Whop's checkout family.
 *
 * `<Checkout>` mints a checkout session from a plan id and owns the whole
 * purchase: `<CheckoutElement />` renders the itemized summary, the live quote,
 * promo entry, whatever fields the account collects (email, phone, address), the
 * payment-method tiles and the pay flow — all inside Whop's own frames. This
 * page draws none of it, so card data never exists in this document, and adding
 * a field in the dashboard needs no deploy here.
 *
 * The buyer flow:
 *
 *   1. The session is minted on mount from `plan`; the price comes from Whop,
 *      never from this page.
 *   2. The buyer pays inside the element. An off-site step (3DS, a bank page)
 *      is driven by the element itself.
 *   3. Whop redirects to `returnUrl` with `payment` and `status`
 *      (`succeeded` | `failed` | `canceled`); `/pay/thanks` only reports what
 *      that says, and fulfilment belongs to the `payment.succeeded` webhook.
 *
 * `onComplete` fires once the result stands, before that redirect — the place
 * for a purchase event. `deposit_started` still fires from this page when the
 * deposit checkout mounts, because starting a checkout is a site action, not a
 * Whop one.
 *
 * Docs: https://docs.whop.com/elements/latest/checkout/overview
 */

export type CheckoutPlanKey = "inspection" | "deposit" | "flat-rate";

export type RoofingCheckoutProps = {
  /** `plan_…` this checkout sells. */
  planId: string;
  planKey: CheckoutPlanKey;
  planName: string;
  /** Whole dollars, used for display and pixel value. */
  amount: number;
  /** Absolute https URL Whop sends the buyer back to. */
  returnUrl: string;
  environment: "production" | "sandbox";
};

/** Whop's appearance API: bronze accent on sand greys, light only. */
const APPEARANCE: Appearance = {
  theme: { appearance: "light", accentColor: "bronze", grayColor: "sand" },
};

export function RoofingCheckout(props: RoofingCheckoutProps) {
  const elements = loadWhop();
  const [loadError, setLoadError] = useState<string | null>(null);

  /** Whop appends `payment` + `status` and keeps the rest, so `plan` rides along. */
  const returnUrl = useMemo(() => {
    const url = new URL(props.returnUrl);
    url.searchParams.set("plan", props.planKey);
    return url.toString();
  }, [props.returnUrl, props.planKey]);

  useEffect(() => {
    if (props.planKey === "deposit") {
      trackWhenReady(WHOP_EVENTS.depositStarted, {
        event_id: newEventId("dep"),
        plan_id: props.planId,
        plan_name: props.planName,
        value: props.amount,
        currency: "USD",
      });
      return;
    }

    trackWhenReady(WHOP_EVENTS.serviceViewed, {
      event_id: newEventId("svc"),
      service: props.planName,
      intent: "checkout",
    });
  }, [props.planKey, props.planId, props.planName, props.amount]);

  if (loadError) {
    return (
      <CheckoutMessage title="Checkout could not load">
        Whop's secure form did not start. Refresh the page, or call us on (555) 010-0199 and we will
        take the payment over the phone. <span className="sr-only">{loadError}</span>
      </CheckoutMessage>
    );
  }

  return (
    <div className="space-y-7">
      <WhopElements
        elements={elements}
        environment={props.environment}
        appearance={APPEARANCE}
        onLoadError={(error) => setLoadError(error.message)}
      >
        <Checkout
          plan={props.planId}
          returnUrl={returnUrl}
          metadata={{ source: "vanguard-roofing.site", plan: props.planKey }}
          onComplete={(result) => {
            if (result.result !== "payment") return;
            trackWhenReady(WHOP_EVENTS.checkoutCompleted, {
              event_id: newEventId("ord"),
              plan_id: props.planId,
              plan_name: props.planName,
              payment_id: result.paymentId,
              value: props.amount,
              currency: "USD",
            });
          }}
          fallback={<CheckoutSkeleton />}
        >
          <CheckoutElement className="min-h-[34rem]" />
        </Checkout>
      </WhopElements>

      <p className="flex items-start gap-2 border-t border-border/70 pt-5 text-[0.75rem] leading-relaxed text-muted-foreground">
        <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-copper" strokeWidth={2.5} />
        Questions before you pay? (555) 010-0199
      </p>
    </div>
  );
}

/** Shown until the checkout element's frame reports loaded. */
function CheckoutSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="rounded-lg border border-border/70 px-4 py-3">
        <p className="text-[0.8125rem] font-bold">Opening the secure checkout…</p>
        <p className="mt-1 text-[0.75rem] text-muted-foreground">
          Whop is loading the price for this plan.
        </p>
      </div>
      <div className="h-12 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

function CheckoutMessage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/80 bg-card p-6">
      <h2 className="text-sm font-bold">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
    </div>
  );
}
