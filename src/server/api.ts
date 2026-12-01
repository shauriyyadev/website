/**
 * All HTTP handlers for the public site and the admin CRM.
 *
 * Public: lead capture, conversion events, a shareable invoice view.
 * Private: lead/invoice/event listing and status changes, guarded by the
 * signed admin cookie. Keeping the validation here means the route files stay
 * tiny and every alias shares one implementation.
 */
import { siteConfig } from "@/config/site.config";
import {
  adminCookie,
  clearAdminCookie,
  isAdminRequest,
  unauthorized,
  verifyAdminPassword,
} from "@/server/admin-auth";
import { getNotifyAddress, renderInvoiceEmail, renderLeadEmail, sendEmail } from "@/server/email";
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
} from "@/server/store";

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

const emailLooksValid = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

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
  const reference = `VR-${lead.id.slice(-6).toUpperCase()}`;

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
      tags: { source: "vanguard-lead", lead_id: lead.id },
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
    return json({ error: "Add at least one line item with a quantity and price." }, { status: 400 });
  }

  const deposit = Number(body["deposit"]);
  const taxRate = Number(body["taxRate"]);
  const payUrl = text(body["payUrl"], 500) || siteConfig.stripePaymentLink;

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
    tags: { source: "vanguard-invoice", invoice_id: invoice.id },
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
  return json({ invoice, publicUrl: `/invoice/${encodeURIComponent(invoice.id)}` });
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

  return json(
    { ok: true },
    { headers: { "Set-Cookie": await adminCookie(request), ...NO_STORE } },
  );
}

export function adminLogout(): Response {
  return json({ ok: true }, { headers: { "Set-Cookie": clearAdminCookie(), ...NO_STORE } });
}

export { LEAD_STATUSES, INVOICE_STATUSES };
