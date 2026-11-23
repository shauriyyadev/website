/**
 * The plans this site sells, in one place.
 *
 * Plan ids are not secrets — they appear in every checkout URL and in the
 * browser bundle, and `<Checkout plan={…}>` mints the session from one. They are
 * written down here so the price a buyer is shown and the plan the checkout
 * sells come from the same source; `VITE_WHOP_PLAN_*` still wins when set, so
 * the site can be pointed at a different account without touching code.
 */

export type PlanKey = "inspection" | "deposit" | "flat-rate";

export const PLAN_DEFAULTS: Record<PlanKey, string> = {
  inspection: "plan_FQZMFE3Qu8CY0",
  deposit: "plan_nypJdfqbEFcm9",
  "flat-rate": "plan_RSxoQM1BnOqMl",
};

const CLIENT_ENV: Record<PlanKey, string> = {
  inspection: "VITE_WHOP_PLAN_INSPECTION",
  deposit: "VITE_WHOP_PLAN_DEPOSIT",
  "flat-rate": "VITE_WHOP_PLAN_FLAT_RATE",
};

/** Plan id for the browser. `import.meta.env` only — never `process.env`. */
export function clientPlanId(plan: PlanKey): string {
  const configured = import.meta.env[CLIENT_ENV[plan]];
  return typeof configured === "string" && configured.trim()
    ? configured.trim()
    : PLAN_DEFAULTS[plan];
}

export function isPlanKey(value: string): value is PlanKey {
  return value === "inspection" || value === "deposit" || value === "flat-rate";
}
