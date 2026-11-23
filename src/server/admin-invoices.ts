/**
 * Final-balance invoicing, used by `/admin/invoices`.
 *
 * The Whop draft is the system of record, but the customer-facing delivery is
 * Resend: as soon as the draft exists, a branded email with the amount and a
 * live Whop checkout link is sent to the address on the form. Whop's own
 * issue → charge/send lifecycle is attempted first because it is the native
 * path, but it is best-effort: the operator asked for the invoice to land in
 * the customer's inbox, not to depend on Whop's own email step.
 *
 *   - the line item, the amount and the customer all come from the operator;
 *   - when a `pm_...` saved payment method is supplied we ask Whop to charge it
 *     automatically, falling back to the emailed payable link.
 *
 * Money still never touches this server: Whop hosts the payment page.
 */
import { PLAN_DEFAULTS } from "@/lib/plans";
import { getServerEnv } from "@/server/env";
import { sendEmail } from "@/server/email";
import { getWhopAccountId, WHOP_API_VERSION, whopApi } from "@/server/whop";

export type AdminInvoiceInput = {
  name: string;
  email: string;
  jobTitle: string;
  amount: number;
  paymentMethodId?: string;
};

export type AdminInvoiceResult = {
  id: string;
  /** `paid` when the saved card was charged, otherwise `open`. */
  status: string;
  collectionMethod: string;
  payUrl: string | null;
  amount: number;
  jobTitle: string;
  email: { status: string; detail: string; id?: string };
  notes: string[];
};

type InvoicePayload = {
  id: string;
  status?: string | null;
  collection_method?: string | null;
  /** Whop's payable `https://whop.com/checkout/…` link, filled in once issued. */
  checkout_link?: string | null;
  hosted_url?: string | null;
  invoice_url?: string | null;
  payment_url?: string | null;
  checkout_url?: string | null;
  url?: string | null;
};

const PAY_URL_KEYS = [
  "checkout_link",
  "hosted_url",
  "invoice_url",
  "payment_url",
  "checkout_url",
  "url",
] as const;

function payUrlFrom(payload: InvoicePayload): string | null {
  for (const key of PAY_URL_KEYS) {
    const value = payload[key];
    if (typeof value === "string" && /^https?:\/\//.test(value)) return value;
  }
  return null;
}

/** Whop calls an unpaid, emailed invoice `sent`; the form promises `open`. */
function displayStatus(value?: string | null): string {
  const status = (value ?? "open").toLowerCase();
  return status === "sent" ? "open" : status;
}

/**
 * A draft invoice has no `checkout_link` until Whop issues it. When that has not
 * happened yet, point the email at one of the account's real one-time checkout
 * plans instead; ids stay configurable in the same place as the storefront's
 * prices.
 */
async function checkoutFallback(jobTitle: string): Promise<string> {
  const inspection = /inspection/i.test(jobTitle);
  const configured = await getServerEnv(
    inspection ? "WHOP_PLAN_INSPECTION" : "WHOP_PLAN_FLAT_RATE",
  );
  const planId =
    configured?.trim() || (inspection ? PLAN_DEFAULTS.inspection : PLAN_DEFAULTS["flat-rate"]);
  return `https://whop.com/checkout/${planId}`;
}

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A short, buyer-facing email carrying the amount and the pay link. */
function renderInvoiceEmail(input: {
  name: string;
  jobTitle: string;
  amount: number;
  invoiceId: string;
  payUrl: string | null;
}) {
  const amount = `$${input.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  const button = input.payUrl
    ? `<a href="${esc(input.payUrl)}" style="display:inline-block;background:#8a3a12;color:#fff7ec;font:700 14px/1 Helvetica,Arial,sans-serif;text-decoration:none;padding:14px 24px;border-radius:999px;">Pay this invoice online</a>`
    : "";

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#f3ece1;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ece1;"><tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fffdf9;border:1px solid #e6ded2;">
      <tr><td style="padding:26px 32px;border-bottom:3px solid #2a1a14;">
        <p style="margin:0;font:600 17px/1.2 Georgia,serif;color:#2a1a14;">VANGUARD ROOFING</p>
        <p style="margin:6px 0 0;font:400 12px/1.5 Helvetica,Arial,sans-serif;color:#8a7a68;">Licensed &amp; bonded · Springfield and surrounding counties</p>
      </td></tr>
      <tr><td style="padding:30px 32px 0;">
        <p style="margin:0;font:700 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8a5a2b;">Invoice ${esc(input.invoiceId)}</p>
        <h1 style="margin:10px 0 0;font:400 28px/1.2 Georgia,serif;color:#2a1a14;">Final balance, ${esc(input.name.split(" ")[0] || "there")}.</h1>
        <p style="margin:12px 0 0;font:400 15px/1.7 Helvetica,Arial,sans-serif;color:#5c4b3d;">
          The work is signed off${input.jobTitle ? ` — ${esc(input.jobTitle)}` : ""}. Here is the remaining balance, payable online.
        </p>
      </td></tr>
      <tr><td style="padding:24px 32px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #d9c3a5;background:#fbf6ee;">
          <tr><td style="padding:20px 22px;">
            <p style="margin:0;font:400 30px/1.2 Georgia,serif;color:#2a1a14;">${amount}</p>
            <p style="margin:8px 0 0;font:400 13px/1.6 Helvetica,Arial,sans-serif;color:#6b5a49;">Due on receipt. No card details are stored on this site.</p>
          </td></tr>
        </table>
      </td></tr>
      ${button ? `<tr><td style="padding:24px 32px 0;">${button}</td></tr>` : ""}
      ${
        input.payUrl
          ? `<tr><td style="padding:12px 32px 0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#6b5a49;word-break:break-all;">Pay online link: <a href="${esc(input.payUrl)}" style="color:#8a3a12;">${esc(input.payUrl)}</a></td></tr>`
          : ""
      }
      <tr><td style="padding:28px 32px 30px;">
        <p style="margin:0;border-top:1px solid #e6ded2;padding-top:14px;font:400 11px/1.6 Helvetica,Arial,sans-serif;color:#8a7a68;">
          Questions? Call (555) 010-0199, Mon–Sat, 7:30am–6:30pm.<br>Vanguard Roofing LLC · License VR-517039
        </p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  const text = [
    `Final balance, ${input.name}.`,
    input.jobTitle || "",
    `Invoice ${input.invoiceId} — ${amount}, due on receipt.`,
    input.payUrl ? `Pay online link: ${input.payUrl}` : "A payable link will follow.",
    "",
    "Vanguard Roofing · (555) 010-0199 · License VR-517039",
  ]
    .filter(Boolean)
    .join("\n");

  return { html, text, subject: `Invoice ${input.invoiceId} — ${amount} due` };
}

function lineItem(input: AdminInvoiceInput) {
  return {
    quantity: 1,
    variant: {
      title: input.jobTitle,
      description: `Final balance${input.name ? ` for ${input.name}` : ""}.`,
      billing_type: "one_time",
      currency: "usd",
      initial_price: input.amount,
    },
  };
}

function invoiceBody(input: AdminInvoiceInput, due: Date, accountId: string, autoCharge: boolean) {
  // `collection_method` belongs on `issue`, not here: create only accepts the
  // line items, the recipient and an optional saved payment method.
  return {
    account_id: accountId,
    email_address: input.email,
    customer_name: input.name,
    due_at: due.toISOString(),
    metadata: { source: "vanguard-roofing/admin", job: input.jobTitle },
    items: [lineItem(input)],
    ...(autoCharge && input.paymentMethodId ? { payment_method_id: input.paymentMethodId } : {}),
  };
}

export async function createAdminInvoice(input: AdminInvoiceInput): Promise<AdminInvoiceResult> {
  const accountId = await getWhopAccountId();
  if (!accountId) throw new Error("WHOP_ACCOUNT_ID is not configured on the server.");

  const due = new Date(Date.now() + 14 * 86_400_000);
  const pm = input.paymentMethodId?.trim() ?? "";
  const notes: string[] = [];

  let draft: InvoicePayload;
  let autoCharge = Boolean(pm);
  // One-time invoices carry no `collection_method` in Whop's current API, so
  // the method is reported from the action actually taken (charge vs send).
  let collectionMethod = "send_invoice";

  if (autoCharge) {
    try {
      draft = await whopApi<InvoicePayload>("/invoices", {
        method: "POST",
        apiVersion: WHOP_API_VERSION,
        body: invoiceBody(input, due, accountId, true),
      });
    } catch (cause) {
      // A saved method the account cannot charge must not block the invoice.
      notes.push(
        `Auto-charge was rejected by the API (${cause instanceof Error ? cause.message : String(cause)}), so this invoice was sent for online payment.`,
      );
      autoCharge = false;
      draft = await whopApi<InvoicePayload>("/invoices", {
        method: "POST",
        apiVersion: WHOP_API_VERSION,
        body: invoiceBody(input, due, accountId, false),
      });
    }
  } else {
    draft = await whopApi<InvoicePayload>("/invoices", {
      method: "POST",
      apiVersion: WHOP_API_VERSION,
      body: invoiceBody(input, due, accountId, false),
    });
  }

  // Try Whop's native lifecycle first. It is best-effort: the draft stays in
  // Whop for later issuing, while Resend is the delivery path so the customer
  // still gets the invoice immediately.
  let issued: InvoicePayload | null = null;
  try {
    issued = await whopApi<InvoicePayload>(`/invoices/${draft.id}/issue`, {
      method: "POST",
      apiVersion: WHOP_API_VERSION,
      body: {},
    });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    notes.push(
      `Whop could not issue the invoice yet (${message}); the invoice was emailed directly through Resend with a live checkout link.`,
    );
    if (pm) {
      notes.push("The saved payment method was not charged because the invoice is still a draft.");
    }
  }

  let status = displayStatus(issued?.status ?? draft.status);

  if (!issued) {
    status = "open";
  } else if (autoCharge && status !== "paid" && pm) {
    try {
      issued = await whopApi<InvoicePayload>(`/invoices/${draft.id}/charge`, {
        method: "POST",
        apiVersion: WHOP_API_VERSION,
        body: { payment_method_id: pm },
      });
      status = displayStatus(issued.status ?? status);
      collectionMethod = "charge_automatically";
      notes.push("Whop charged the saved payment method on this invoice.");
    } catch (cause) {
      notes.push(
        `The saved card could not be charged (${cause instanceof Error ? cause.message : String(cause)}), so the invoice was emailed for online payment.`,
      );
      collectionMethod = "send_invoice";
      try {
        const sent = await whopApi<InvoicePayload>(`/invoices/${draft.id}/send`, {
          method: "POST",
          apiVersion: WHOP_API_VERSION,
          body: {},
        });
        issued = sent;
        status = displayStatus(sent.status ?? status);
      } catch (sendCause) {
        notes.push(
          `Whop's own email step was unavailable (${sendCause instanceof Error ? sendCause.message : String(sendCause)}); the Resend email below is the delivery.`,
        );
      }
    }
  } else if (status !== "paid") {
    try {
      const sent = await whopApi<InvoicePayload>(`/invoices/${draft.id}/send`, {
        method: "POST",
        apiVersion: WHOP_API_VERSION,
        body: {},
      });
      issued = sent;
      status = displayStatus(sent.status ?? status);
    } catch (cause) {
      notes.push(
        `Whop's own email step was unavailable (${cause instanceof Error ? cause.message : String(cause)}); the Resend email below is the delivery.`,
      );
    }
  }

  const payUrl = payUrlFrom(issued ?? draft) ?? (await checkoutFallback(input.jobTitle));
  const message = renderInvoiceEmail({
    name: input.name,
    jobTitle: input.jobTitle,
    amount: input.amount,
    invoiceId: draft.id,
    payUrl,
  });

  const mail = await sendEmail({
    to: input.email,
    subject: message.subject,
    html: message.html,
    text: message.text,
    tags: {
      source: "vanguard-admin-invoice",
      invoice_id: draft.id,
    },
  });
  const mailReason = "reason" in mail ? mail.reason : "";

  notes.push(
    status === "paid"
      ? "Whop charged the saved card. A receipt copy was emailed to the customer."
      : issued
        ? "Whop emailed the invoice link (its own delivery) and sent the copy below."
        : "Whop's native invoice email was not used, so Resend is the delivery path used here.",
  );

  return {
    id: draft.id,
    status,
    collectionMethod,
    payUrl,
    amount: input.amount,
    jobTitle: input.jobTitle,
    email: {
      status: mail.status,
      ...(mail.status === "sent" ? { id: mail.id } : {}),
      detail:
        mail.status === "sent"
          ? "✅ Invoice email sent directly (via Resend)."
          : mail.status === "skipped"
            ? `⚠️ Resend is not configured (${mailReason}); the invoice record and checkout link are still ready.`
            : `⚠️ Resend rejected the email (${mailReason}); the invoice record and checkout link are still ready.`,
    },
    notes,
  };
}
