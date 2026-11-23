import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";

type ThanksSearch = {
  payment?: string;
  status?: string;
  plan?: string;
};

export const Route = createFileRoute("/pay/thanks")({
  validateSearch: (search: Record<string, unknown>): ThanksSearch => ({
    ...(typeof search["payment"] === "string" ? { payment: search["payment"] } : {}),
    ...(typeof search["status"] === "string" ? { status: search["status"] } : {}),
    ...(typeof search["plan"] === "string" ? { plan: search["plan"] } : {}),
  }),
  head: () => ({
    meta: [{ title: "Payment status · Vanguard Roofing" }],
  }),
  component: ThanksPage,
});

function ThanksPage() {
  const { payment, status, plan } = Route.useSearch();
  const retryHref =
    plan === "deposit"
      ? "/pay/deposit"
      : plan === "flat-rate"
        ? "/pay/flat-rate"
        : "/pay/inspection";

  const copy =
    status === "succeeded"
      ? {
          eyebrow: "Payment received",
          title: "You're all set",
          body: "Your payment went through and a receipt is on its way to your email. We'll be in touch with next steps shortly.",
        }
      : status === "failed" || status === "canceled"
        ? {
            eyebrow: "Not completed",
            title: "Your payment didn't go through",
            body: "No money was taken. You can try again with another payment method, or call us on (555) 010-0199 and we'll take it from there.",
          }
        : {
            eyebrow: "Processing",
            title: "Confirming your payment",
            body: "Your bank is still deciding. We'll email you as soon as it clears — no need to do anything else.",
          };

  const tone =
    status === "succeeded"
      ? "bg-copper"
      : status === "failed" || status === "canceled"
        ? "bg-destructive"
        : "bg-ink";

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader base="/" />
      <main className="mx-auto w-full max-w-xl px-4 py-12 sm:py-16">
        <Link
          to="/"
          className="link-quiet inline-flex items-center gap-1.5 text-[0.8125rem] font-bold text-copper transition-colors hover:text-copper-hover"
        >
          <span aria-hidden="true">←</span> Back to Vanguard Roofing
        </Link>
        <div className="mt-6 rounded-xl border border-border/80 bg-card p-8 sm:p-10">
          <span
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full text-primary-foreground ${tone}`}
          >
            {status === "succeeded" ? "✓" : status ? "!" : "…"}
          </span>

          <p className="eyebrow mt-7 flex items-center gap-3 text-copper">
            <span aria-hidden="true" className="h-px w-6 bg-copper/40" />
            {copy.eyebrow}
          </p>
          <h1 className="display-md mt-3 text-[1.75rem]">{copy.title}</h1>
          <p className="mt-3 text-sm leading-[1.7] text-muted-foreground">{copy.body}</p>

          {payment ? (
            <p className="mt-6 rounded-lg bg-copper-soft/60 px-4 py-3 text-xs font-semibold text-copper-soft-foreground">
              Payment reference: <span className="numeral">{payment}</span>
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            {(status === "failed" || status === "canceled") && (
              <a href={retryHref} className="btn-copper">
                Try again
              </a>
            )}
            <Link
              to="/"
              className="btn-soft inline-flex items-center justify-center rounded-full border border-border px-6 py-3 text-[0.8125rem] font-bold hover:border-copper/40"
            >
              Back to home
            </Link>
          </div>
        </div>

        <p className="mt-5 text-center text-[0.6875rem] leading-relaxed text-muted-foreground">
          This page only displays the outcome. Access and invoices are confirmed by Whop's
          <code className="mx-1">payment.succeeded</code>
          webhook.
        </p>
      </main>
    </div>
  );
}
