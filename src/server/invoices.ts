/**
 * Invoices, created from the hosted runtime.
 *
 * The lifecycle Whop expects is draft → issue → send:
 *
 *   1. `POST /invoices` builds a draft for an email address, creating the member
 *      if needed. Drafts never charge anyone.
 *   2. `POST /invoices/{id}/issue` opens it and fixes the totals. Issuing is what
 *      makes the invoice payable; it does not email anybody.
 *   3. `POST /invoices/{id}/send` emails the open invoice with its own checkout
 *      link. That link is the only "checkout link" this site needs — the payment
 *      pages keep the embedded Whop element.
 *
 * If Whop cannot issue the invoice (pending account verification is the usual
 * reason), the draft is deliberately kept. It is the durable lead record both
 * dashboards read; our Resend email carries the payable fallback link.
 *
 * Nothing here touches card data: Whop hosts the payment page.
 *
 * Amounts are configured, not hard-coded: `ESTIMATE_INVOICE_AMOUNT` (dollars).
 * Set it to `0` to stop invoicing estimate requests entirely and only email the
 * summary.
 */
import { getServerEnv } from "@/server/env";
import { getWhopAccountId, WHOP_API_VERSION, whopApi } from "@/server/whop";

/** What the estimate form bills when nobody has configured an amount. */
const DEFAULT_ESTIMATE_AMOUNT = 149;

export type IssuedInvoice = {
  id: string;
  number: string;
  /** Human amount, e.g. "$149.00". */
  amount: string;
  /** Human due date, e.g. "Dec 2, 2026". */
  due: string;
};

export function logInvoice(event: string, payload: Record<string, unknown>) {
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...payload }));
}

/** `ESTIMATE_INVOICE_AMOUNT` in dollars; `0` disables invoicing. */
export async function getEstimateInvoiceAmount(): Promise<number> {
  const raw = (await getServerEnv("ESTIMATE_INVOICE_AMOUNT"))?.trim();
  if (!raw) return DEFAULT_ESTIMATE_AMOUNT;

  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

type CreateInvoiceArgs = {
  email: string;
  name: string;
  /** Extra address that also receives the invoice (the business inbox). */
  copyTo?: string;
  phone?: string;
  address?: string;
  /** Same id the browser sends to the pixel, so a lead cannot be counted twice. */
  eventId?: string;
  service: string;
  notes: string;
  amount: number;
  /** Days until payment is due. */
  dueInDays?: number;
};

/**
 * Creates, issues and emails one invoice. Returns null when invoicing is
 * disabled or Whop rejects the call — the caller keeps the lead either way.
 */
export async function createAndSendInvoice(args: CreateInvoiceArgs): Promise<IssuedInvoice | null> {
  if (args.amount <= 0) return null;

  const accountId = await getWhopAccountId();
  if (!accountId) {
    logInvoice("invoice.unconfigured", { reason: "WHOP_ACCOUNT_ID is empty" });
    return null;
  }

  const due = new Date(Date.now() + (args.dueInDays ?? 14) * 86_400_000);
  const copyTo = args.copyTo?.trim();
  let draftId: string | null = null;

  try {
    const draft = await whopApi<{ id: string; number?: string | null }>("/invoices", {
      method: "POST",
      apiVersion: WHOP_API_VERSION,
      body: {
        account_id: accountId,
        email_address: args.email,
        customer_name: args.name,
        ...(copyTo && copyTo.toLowerCase() !== args.email.toLowerCase()
          ? { recipient_emails: [args.email, copyTo] }
          : {}),
        due_at: due.toISOString(),
        metadata: {
          source: "vanguard-roofing/estimate-form",
          service: args.service || "Not specified",
          ...(args.name ? { name: args.name } : {}),
          ...(args.email ? { email: args.email } : {}),
          ...(args.phone ? { phone: args.phone } : {}),
          ...(args.address ? { address: args.address.slice(0, 300) } : {}),
          ...(args.notes ? { notes: args.notes.slice(0, 500) } : {}),
          ...(args.eventId ? { event_id: args.eventId } : {}),
        },
        items: [
          {
            quantity: 1,
            variant: {
              title: "Roof inspection",
              description:
                "Full roof, attic and gutter inspection with a dated photo report and a fixed repair price. Credited in full against the work if you hire us.",
              billing_type: "one_time",
              currency: "usd",
              initial_price: args.amount,
            },
          },
        ],
      },
    });

    draftId = draft.id;

    await whopApi(`/invoices/${draft.id}/issue`, {
      method: "POST",
      apiVersion: WHOP_API_VERSION,
      body: {},
    });

    /*
     * Issuing opened the invoice; sending is what actually emails the buyer the
     * hosted pay link. If the email step fails the invoice still exists and is
     * payable from the dashboard, but our own confirmation must not promise an
     * email that never went out — so it reports no invoice and shows the
     * inspection link instead.
     */
    try {
      await whopApi(`/invoices/${draft.id}/send`, {
        method: "POST",
        apiVersion: WHOP_API_VERSION,
        body: {},
      });
    } catch (cause) {
      logInvoice("invoice.send_failed", {
        id: draft.id,
        message: cause instanceof Error ? cause.message : String(cause),
      });
      return null;
    }

    const invoice: IssuedInvoice = {
      id: draft.id,
      number: draft.number ?? draft.id.replace(/^pay_/, "#").toUpperCase(),
      amount: `$${args.amount.toFixed(2)}`,
      due: due.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    };

    logInvoice("invoice.sent", { id: invoice.id, amount: args.amount, email: args.email });
    return invoice;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    logInvoice("invoice.failed", {
      email: args.email,
      message,
    });

    /*
     * Keep the draft when issue/send fails (account verification pending is
     * the usual reason). The invoice is the durable lead record, so voiding it
     * would hide a real submission from the invoices and leads dashboards.
     * Our own Resend email still goes out with the payable fallback link.
     */
    if (draftId) {
      logInvoice("invoice.draft_retained", { id: draftId, email: args.email, message });
    }

    return null;
  }
}
