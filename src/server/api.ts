/**
 * All HTTP handlers for the public site and the admin CRM.
 *
 * Public: lead capture, conversion events, a shareable invoice view.
 * Private: lead/invoice/event listing and status changes, guarded by the
 * signed admin cookie. Keeping the validation here means the route files stay
 * tiny and every alias shares one implementation.
 */
import {
  configuredPaymentProviders,
  paymentProviderByKey,
  siteConfig,
  type PaymentProviderConfig,
} from "@/config/site.config";
import {
  adminCookie,
  clearAdminCookie,
  isAdminRequest,
  unauthorized,
  verifyAdminPassword,
} from "@/server/admin-auth";
import { getNotifyAddress, renderInvoiceEmail, renderLeadEmail, sendEmail } from "@/server/email";
import { getServerEnv } from "@/server/env";
import {
  createEvent,
  createInvoice,
  createLead,
  getInvoice,
  listEvents,
  listInvoices,
  listLeads,
  markInvoiceSent,
  markInvoiceStatus,
  recordInvoiceEvent,
  updateLead,
  type InvoiceStatus,
  type LeadStatus,
  type PaymentLink,
} from "@/server/store";
import {
  createStripeCheckoutSession,
  stripeCheckoutConfigured,
  verifyStripeSignature,
} from "@/server/stripe";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const LEAD_STATUSES: LeadStatus[] = [
  "New Lead",
  "Inspection Scheduled",
  "Quote Sent",
  "Job Won",
  "Closed",
];
const INVOICE_STATUSES: InvoiceStatus[] = ["Draft", "Sent", "Unpaid", "Paid"];

function json(body: unknown, init?: ResponseInit): Response {
  return Response.json(body, { ...init, headers: { ...NO_STORE, ...init?.headers } });
}

async function bodyOf(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value = (await request.json()) as unknown;
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

const text = (value: unknown, max = 500): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const emailLooksValid = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/**
 * Forward a lead to the contractor's CRM / automation endpoint.
 *
 * The destination comes from `WEBHOOK_URL` first so production can change it
 * without a rebuild, then falls back to `siteConfig.webhookUrl`. Failures are
 * logged and swallowed: a webhook outage must never lose the lead that is
 * already saved in the local store or block the homeowner's confirmation.
 */
async function forwardLeadWebhook(
  payload: Record<string, unknown>,
  reference: string,
): Promise<void> {
  const url = (await getServerEnv("WEBHOOK_URL")) || siteConfig.webhookUrl.trim();
  if (!url) return;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "lead.created",
        reference,
        submittedAt: new Date().toISOString(),
        site: siteConfig.siteUrl,
        company: siteConfig.company.name,
        ...payload,
      }),
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) {
      console.error(
        JSON.stringify({ at: new Date().toISOString(), event: "webhook.lead.rejected", status: response.status, reference }),
      );
    }
  } catch (cause) {
    console.error(
      JSON.stringify({
        at: new Date().toISOString(),
        event: "webhook.lead.failed",
        reference,
        reason: cause instanceof Error ? cause.message : String(cause),
      }),
    );
  }
}

function originFrom(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host") || new URL(request.url).host;
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/* ------------------------------- leads -------------------------------- */

export async function leadsGet(request: Request): Promise<Response> {
  if (!(await isAdminRequest(request))) return unauthorized();
  const items = await listLeads();
  return json({ checkedAt: new Date().toISOString(), count: items.length, items });
}

export async function leadsPost(request: Request): Promise<Response> {
  const body = await bodyOf(request);
  if (!body) return json({ error: "Expected a JSON body." }, { status: 400 });

  const name = text(body["name"], 120);
  const phone = text(body["phone"], 40);
  const email = text(body["email"], 200);
  const address = text(body["address"], 300);
  const service = text(body["service"], 120) || "Roof Inspection";
  const urgency = text(body["urgency"], 60) || "Planned";
  const notes = text(body["notes"], 2000);
  const estimateRange = text(body["estimateRange"], 80);
  const source = text(body["source"], 40) || "website";
  const page = text(body["page"], 200) || "/";

  if (!name) return json({ error: "Your name is required." }, { status: 400 });
  if (!phone && !email) {
    return json({ error: "Add a phone number or an email address." }, { status: 400 });
  }
  if (email && !emailLooksValid(email)) {
    return json({ error: "That email address looks invalid." }, { status: 400 });
  }

  const lead = await createLead({
    name,
    phone,
    email,
    address,
    service,
    urgency,
    notes,
    estimateRange,
    source,
    page,
  });
  const reference = `AS-${lead.id.slice(-6).toUpperCase()}`;

  const estimator = asRecord(body["estimator"]);
  const zip = text(body["zip"], 10);

  await forwardLeadWebhook(
    {
      name,
      phone,
      email,
      address,
      zip,
      service,
      urgency,
      notes,
      estimateRange,
      source,
      page,
      leadId: lead.id,
      ...(Object.keys(estimator).length > 0 ? { estimator } : {}),
    },
    reference,
  );

  let emailStatus: "sent" | "skipped" | "failed" = "skipped";
  if (email) {
    const message = renderLeadEmail(lead, reference);
    const notify = await getNotifyAddress();
    const mail = await sendEmail({
      to: email,
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(notify ? { bcc: [notify], replyTo: notify } : {}),
      tags: { source: "apex-lead", lead_id: lead.id },
    });
    emailStatus = mail.status;
  }

  return json({ ok: true, reference, lead, email: emailStatus }, { status: 201 });
}

export async function leadPatch(request: Request, leadId: string): Promise<Response> {
  if (!(await isAdminRequest(request))) return unauthorized();
  const body = await bodyOf(request);
  if (!body) return json({ error: "Expected a JSON body." }, { status: 400 });

  const status = text(body["status"], 40) as LeadStatus;
  if (!LEAD_STATUSES.includes(status)) {
    return json({ error: "Unknown lead status." }, { status: 400 });
  }

  const lead = await updateLead(leadId, { status });
  if (!lead) return json({ error: "Lead not found." }, { status: 404 });
  return json({ ok: true, lead });
}

/* ------------------------------- events ------------------------------- */

export async function eventsGet(request: Request): Promise<Response> {
  if (!(await isAdminRequest(request))) return unauthorized();
  const items = await listEvents();
  return json({ checkedAt: new Date().toISOString(), count: items.length, items });
}

export async function eventsPost(request: Request): Promise<Response> {
  const body = await bodyOf(request);
  if (!body) return new Response(null, { status: 204 });

  const name = text(body["name"], 80);
  if (!name) return new Response(null, { status: 204 });

  await createEvent(name, text(body["page"], 200) || "/", text(body["value"], 120));
  return new Response(null, { status: 204 });
}

/* ------------------------------ invoices ------------------------------ */

/**
 * Freeze the chosen payment routes onto the invoice. `paymentProvider` can be
 * `all` (every configured route), a provider key, or `none`. An explicit link
 * override wins and becomes the primary `payUrl` used in email.
 */
function buildInvoicePayments(
  requestedProvider: string,
  overrideUrl: string,
): { paymentLinks: PaymentLink[]; payUrl: string } {
  let selected: PaymentProviderConfig[];

  if (requestedProvider === "none") {
    selected = [];
  } else if (!requestedProvider || requestedProvider === "all") {
    selected = configuredPaymentProviders();
  } else {
    const provider = paymentProviderByKey(requestedProvider);
    selected = provider ? [provider] : [];
  }

  let paymentLinks: PaymentLink[] = selected
    .map((provider) => ({
      key: provider.key,
      name: provider.name,
      kind: provider.kind,
      description: provider.description.trim(),
      url: provider.url.trim(),
      instructions: provider.instructions.trim(),
      methods: [...provider.methods],
    }))
    .filter((link) => link.url || link.instructions);

  if (overrideUrl) {
    paymentLinks =
      paymentLinks.length === 1
        ? [{ ...paymentLinks[0]!, url: overrideUrl }]
        : [
            {
              key: "custom",
              name: "Secure payment link",
              kind: "online",
              description: "Reserved for this invoice.",
              url: overrideUrl,
              instructions: "",
              methods: [],
            },
            ...paymentLinks,
          ];
  }

  const payUrl = overrideUrl || paymentLinks.find((link) => link.url)?.url || "";
  return { paymentLinks, payUrl };
}

export async function invoicesGet(request: Request): Promise<Response> {
  if (!(await isAdminRequest(request))) return unauthorized();
  const items = await listInvoices();
  return json({ checkedAt: new Date().toISOString(), count: items.length, items });
}

export async function invoicesPost(request: Request): Promise<Response> {
  if (!(await isAdminRequest(request))) return unauthorized();
  const body = await bodyOf(request);
  if (!body) return json({ error: "Expected a JSON body." }, { status: 400 });

  const name = text(body["name"], 120);
  const email = text(body["email"], 200);
  const rawItems = Array.isArray(body["lineItems"]) ? body["lineItems"] : [];

  if (!name) return json({ error: "Customer name is required." }, { status: 400 });
  if (!emailLooksValid(email)) {
    return json({ error: "A valid customer email is required." }, { status: 400 });
  }

  const lineItems = rawItems
    .map((raw) => {
      const item = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
      return {
        description: text(item["description"], 240),
        quantity: Number(item["quantity"]),
        unitPrice: Number(item["unitPrice"]),
      };
    })
    .filter((item) => item.description && Number.isFinite(item.quantity) && item.quantity > 0);

  if (lineItems.length === 0) {
    return json(
      { error: "Add at least one line item with a quantity and price." },
      { status: 400 },
    );
  }

  const deposit = Number(body["deposit"]);
  const taxRate = Number(body["taxRate"]);
  const { paymentLinks, payUrl } = buildInvoicePayments(
    text(body["paymentProvider"], 60) || "all",
    text(body["payUrl"], 500),
  );

  const invoice = await createInvoice({
    name,
    email,
    phone: text(body["phone"], 40),
    address: text(body["address"], 300),
    service: text(body["service"], 120) || "Roofing",
    lineItems,
    ...(Number.isFinite(taxRate) ? { taxRate } : {}),
    ...(Number.isFinite(deposit) ? { deposit } : {}),
    ...(payUrl ? { payUrl } : {}),
    paymentLinks,
    ...(text(body["dueDate"], 40) ? { dueDate: text(body["dueDate"], 40) } : {}),
  });

  const publicUrl = `${originFrom(request)}/invoice/${encodeURIComponent(invoice.id)}`;
  const message = renderInvoiceEmail(invoice, publicUrl);
  const mail = await sendEmail({
    to: invoice.email,
    subject: message.subject,
    html: message.html,
    text: message.text,
    replyTo: siteConfig.company.email,
    tags: { source: "apex-invoice", invoice_id: invoice.id },
  });

  if (mail.status === "sent") await markInvoiceSent(invoice.id);
  const saved = (await getInvoice(invoice.id)) ?? invoice;

  return json(
    {
      ...saved,
      publicUrl,
      email: {
        status: mail.status,
        ...(mail.status === "sent" ? { id: mail.id } : {}),
        detail:
          mail.status === "sent"
            ? "Invoice email sent through Resend."
            : mail.status === "skipped"
              ? "Resend is not configured. The invoice is saved and the public link is ready."
              : `Resend rejected the email (${mail.reason}). The invoice and public link are still ready.`,
      },
    },
    { status: 201 },
  );
}

export async function invoiceGet(_request: Request, invoiceId: string): Promise<Response> {
  const invoice = await getInvoice(invoiceId);
  if (!invoice) return json({ error: "Invoice not found." }, { status: 404 });
  return json({
    invoice,
    publicUrl: `/invoice/${encodeURIComponent(invoice.id)}`,
    stripeCheckoutEnabled: await stripeCheckoutConfigured(),
  });
}

export async function invoicePatch(request: Request, invoiceId: string): Promise<Response> {
  if (!(await isAdminRequest(request))) return unauthorized();
  const body = await bodyOf(request);
  if (!body) return json({ error: "Expected a JSON body." }, { status: 400 });

  const status = text(body["status"], 20) as InvoiceStatus;
  if (!INVOICE_STATUSES.includes(status)) {
    return json({ error: "Unknown invoice status." }, { status: 400 });
  }

  const invoice = await markInvoiceStatus(invoiceId, status);
  if (!invoice) return json({ error: "Invoice not found." }, { status: 404 });
  if (status === "Paid") await recordInvoiceEvent("invoice_paid", invoice);
  return json({ ok: true, invoice });
}

/* --------------------------- stripe payments --------------------------- */

function logPayment(event: string, payload: Record<string, unknown>): void {
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...payload }));
}

/**
 * Creates a Stripe Checkout Session for one invoice balance. Called by the
 * public invoice page only when `STRIPE_SECRET_KEY` is configured; otherwise
 * the page falls back to the hosted links and manual instructions.
 */
export async function stripeCheckoutPost(request: Request): Promise<Response> {
  const body = await bodyOf(request);
  if (!body) return json({ error: "Expected a JSON body." }, { status: 400 });

  const invoiceId = text(body["invoiceId"], 80);
  if (!invoiceId) return json({ error: "An invoice id is required." }, { status: 400 });

  const invoice = await getInvoice(invoiceId);
  if (!invoice) return json({ error: "Invoice not found." }, { status: 404 });
  if (invoice.status === "Paid") {
    return json({ error: "This invoice is already paid in full." }, { status: 409 });
  }

  const result = await createStripeCheckoutSession(invoice, originFrom(request));
  if (!result.ok) {
    logPayment("stripe.checkout.failed", { invoiceId, reason: result.reason });
    return json(
      {
        error:
          "Secure checkout is temporarily unavailable. Choose another payment option or call the office.",
      },
      { status: 503 },
    );
  }

  await createEvent(
    "invoice_checkout_started",
    `/invoice/${encodeURIComponent(invoice.id)}`,
    `${invoice.id} · $${invoice.total.toLocaleString("en-US")}`,
  );
  logPayment("stripe.checkout.created", { invoiceId, sessionId: result.id });
  return json({ ok: true, id: result.id, url: result.url }, { status: 201 });
}

/**
 * Verifies `Stripe-Signature` against the raw body, then marks the matching
 * invoice Paid on `checkout.session.completed` (and the delayed ACH variant).
 */
export async function stripeWebhookPost(request: Request): Promise<Response> {
  const secret = await getServerEnv("STRIPE_WEBHOOK_SECRET");
  if (!secret) {
    logPayment("stripe.webhook.unconfigured", { reason: "STRIPE_WEBHOOK_SECRET is empty" });
    return json({ error: "STRIPE_WEBHOOK_SECRET is not configured." }, { status: 500 });
  }

  const raw = await request.text();
  const header = request.headers.get("stripe-signature") ?? "";
  if (!(await verifyStripeSignature(raw, header, secret))) {
    logPayment("stripe.webhook.rejected", { reason: "Invalid signature" });
    return json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: Record<string, unknown>;
  try {
    event = asRecord(JSON.parse(raw) as unknown);
  } catch {
    logPayment("stripe.webhook.invalid_json", {});
    return json({ error: "Invalid JSON." }, { status: 400 });
  }

  const type = text(event["type"], 80) || "unknown";
  const supported =
    type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded";

  if (!supported) {
    logPayment("stripe.webhook.ignored", { type });
    return json({ received: true, ignored: type }, { status: 200 });
  }

  const session = asRecord(asRecord(event["data"])["object"]);
  const paymentStatus = text(session["payment_status"], 40);
  const metadata = asRecord(session["metadata"]);
  const invoiceId = text(metadata["invoice_id"], 80) || text(session["client_reference_id"], 80);

  // Card payments are paid on `completed`; ACH can complete unpaid and settle
  // later through `async_payment_succeeded`.
  if (type === "checkout.session.completed" && paymentStatus && paymentStatus !== "paid") {
    logPayment("stripe.webhook.awaiting_payment", {
      type,
      invoiceId,
      paymentStatus,
      sessionId: text(session["id"], 120),
    });
    return json({ received: true, awaiting: paymentStatus }, { status: 200 });
  }

  if (!invoiceId) {
    logPayment("stripe.webhook.missing_invoice", { type, sessionId: text(session["id"], 120) });
    return json({ received: true, ignored: "missing invoice id" }, { status: 200 });
  }

  const invoice = await getInvoice(invoiceId);
  if (!invoice) {
    logPayment("stripe.webhook.unknown_invoice", { type, invoiceId });
    return json({ received: true, ignored: "unknown invoice" }, { status: 200 });
  }

  if (invoice.status !== "Paid") {
    await markInvoiceStatus(invoice.id, "Paid");
    await recordInvoiceEvent("invoice_paid", invoice);
    logPayment("stripe.webhook.invoice_paid", {
      type,
      invoiceId: invoice.id,
      sessionId: text(session["id"], 120),
      amountTotal: session["amount_total"],
    });
  } else {
    logPayment("stripe.webhook.already_paid", {
      type,
      invoiceId: invoice.id,
      sessionId: text(session["id"], 120),
    });
  }

  return json({ received: true }, { status: 200 });
}

/* -------------------------------- auth -------------------------------- */

export async function adminSession(request: Request): Promise<Response> {
  return json({ authenticated: await isAdminRequest(request) });
}

export async function adminLogin(request: Request): Promise<Response> {
  const body = await bodyOf(request);
  if (!body) return json({ error: "Expected a JSON body." }, { status: 400 });
  const password = text(body["password"], 200);

  if (!(await verifyAdminPassword(password))) {
    return json({ error: "That password is not correct." }, { status: 401 });
  }

  return json({ ok: true }, { headers: { "Set-Cookie": await adminCookie(request), ...NO_STORE } });
}

export function adminLogout(): Response {
  return json({ ok: true }, { headers: { "Set-Cookie": clearAdminCookie(), ...NO_STORE } });
}

export { LEAD_STATUSES, INVOICE_STATUSES };
