/**
 * Optional transactional email through Resend.
 *
 * The CRM works without email: an invoice is still saved and gets a public
 * `/invoice/:id` link. When `RESEND_API_KEY` is present, the same invoice and
 * lead confirmations are delivered as branded HTML as well.
 */
import { fullAddress, siteConfig } from "@/config/site.config";
import { getServerEnv } from "@/server/env";
import type { Invoice, Lead } from "@/server/store";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = `${siteConfig.company.name} <onboarding@resend.dev>`;

export type EmailMessage = {
  to: string;
  bcc?: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  tags?: Record<string, string>;
};

export type EmailResult =
  | { status: "sent"; id: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; reason: string };

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const apiKey = await getServerEnv("RESEND_API_KEY");
  if (!apiKey) return { status: "skipped", reason: "RESEND_API_KEY is empty" };

  const from = (await getServerEnv("ESTIMATE_FROM_EMAIL"))?.trim() || DEFAULT_FROM;

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        ...(message.bcc?.length ? { bcc: message.bcc } : {}),
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
        ...(message.tags ? { tags: message.tags } : {}),
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (!response.ok) {
      return {
        status: "failed",
        reason: `${response.status} ${payload.message ?? payload.name ?? response.statusText}`,
      };
    }

    return { status: "sent", id: payload.id ?? "unknown" };
  } catch (cause) {
    return { status: "failed", reason: cause instanceof Error ? cause.message : String(cause) };
  }
}

export async function getNotifyAddress(): Promise<string | undefined> {
  const value = (await getServerEnv("ESTIMATE_NOTIFY_EMAIL"))?.trim();
  return value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : undefined;
}

export async function notifyBusiness(subject: string, text: string): Promise<void> {
  const notify = await getNotifyAddress();
  if (!notify) return;
  await sendEmail({
    to: notify,
    subject,
    text,
    html: `<pre style="font:14px/1.65 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap">${escapeHtml(text)}</pre>`,
    tags: { source: "vanguard-crm" },
  });
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const money = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

function shell(title: string, body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f3ece1;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ece1;"><tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fffdf9;border:1px solid #e6ded2;">
      <tr><td style="padding:26px 32px;border-bottom:3px solid #2a1a14;">
        <p style="margin:0;font:600 17px/1.2 Georgia,serif;color:#2a1a14;">${escapeHtml(siteConfig.company.name.toUpperCase())}</p>
        <p style="margin:6px 0 0;font:400 12px/1.5 Helvetica,Arial,sans-serif;color:#8a7a68;">${escapeHtml(siteConfig.company.insurance)} · ${escapeHtml(fullAddress)}</p>
      </td></tr>
      ${body}
      <tr><td style="padding:26px 32px 30px;">
        <p style="margin:0;border-top:1px solid #e6ded2;padding-top:14px;font:400 11px/1.6 Helvetica,Arial,sans-serif;color:#8a7a68;">
          ${escapeHtml(siteConfig.company.name)} · ${escapeHtml(siteConfig.company.phoneDisplay)} · License ${escapeHtml(siteConfig.company.license)}
        </p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

export function renderLeadEmail(lead: Lead, reference: string) {
  const rows: Array<[string, string]> = [
    ["Service", lead.service],
    ["Urgency", lead.urgency],
    ...(lead.address ? ([["Property", lead.address]] as Array<[string, string]>) : []),
    ...(lead.estimateRange
      ? ([["Estimate range", lead.estimateRange]] as Array<[string, string]>)
      : []),
    ...(lead.phone ? ([["Phone", lead.phone]] as Array<[string, string]>) : []),
  ];

  const details = rows
    .map(
      ([label, value]) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #e6ded2;font:600 12px/1.4 Helvetica,Arial,sans-serif;color:#7a6a58;text-transform:uppercase;letter-spacing:.06em;width:34%;vertical-align:top;">${escapeHtml(label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #e6ded2;font:400 15px/1.55 Georgia,serif;color:#2a1a14;vertical-align:top;">${escapeHtml(value)}</td>
      </tr>`,
    )
    .join("");

  const html = shell(
    "Your roof estimate request",
    `<tr><td style="padding:30px 32px 0;">
      <p style="margin:0;font:700 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8a5a2b;">Reference ${escapeHtml(reference)}</p>
      <h1 style="margin:10px 0 0;font:400 30px/1.2 Georgia,serif;color:#2a1a14;">We have your request, ${escapeHtml(lead.name.split(" ")[0] || "there")}.</h1>
      <p style="margin:12px 0 0;font:400 15px/1.7 Helvetica,Arial,sans-serif;color:#5c4b3d;">A project manager reads every submission personally. You will hear from us within one business day with next steps, timing and a fixed price.</p>
    </td></tr>
    <tr><td style="padding:24px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${details}</table></td></tr>
    ${lead.notes ? `<tr><td style="padding:20px 32px 0;"><p style="margin:0 0 6px;font:700 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7a6a58;">What you told us</p><p style="margin:0;font:400 14px/1.7 Georgia,serif;color:#2a1a14;">${escapeHtml(lead.notes)}</p></td></tr>` : ""}
    <tr><td style="padding:28px 32px 0;"><p style="margin:0;font:400 13px/1.7 Helvetica,Arial,sans-serif;color:#6b5a49;">Questions? Reply to this email or call <a href="tel:${escapeHtml(siteConfig.company.phoneHref)}" style="color:#8a3a12;text-decoration:none;font-weight:700;">${escapeHtml(siteConfig.company.phoneDisplay)}</a>.</p></td></tr>`,
  );

  const text = [
    `We have your request, ${lead.name}.`,
    `Reference: ${reference}`,
    "",
    `Service: ${lead.service}`,
    `Urgency: ${lead.urgency}`,
    ...(lead.address ? [`Property: ${lead.address}`] : []),
    ...(lead.estimateRange ? [`Estimate range: ${lead.estimateRange}`] : []),
    ...(lead.notes ? ["", `What you told us: ${lead.notes}`] : []),
    "",
    `Questions? Reply to this email or call ${siteConfig.company.phoneDisplay}.`,
  ].join("\n");

  return { html, text, subject: `Your roof estimate request — ${siteConfig.company.name}` };
}

export function renderInvoiceEmail(invoice: Invoice, publicUrl: string) {
  const lines = invoice.lineItems
    .map(
      (item) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid #e6ded2;font:400 14px/1.5 Helvetica,Arial,sans-serif;color:#2a1a14;">${escapeHtml(item.description)}</td>
        <td style="padding:9px 0;border-bottom:1px solid #e6ded2;font:400 14px/1.5 Helvetica,Arial,sans-serif;color:#6b5a49;text-align:center;">${item.quantity}</td>
        <td style="padding:9px 0;border-bottom:1px solid #e6ded2;font:400 14px/1.5 Helvetica,Arial,sans-serif;color:#6b5a49;text-align:right;">${money(item.unitPrice)}</td>
        <td style="padding:9px 0;border-bottom:1px solid #e6ded2;font:600 14px/1.5 Helvetica,Arial,sans-serif;color:#2a1a14;text-align:right;">${money(item.quantity * item.unitPrice)}</td>
      </tr>`,
    )
    .join("");

  const payButton = invoice.payUrl
    ? `<tr><td style="padding:24px 32px 0;"><a href="${escapeHtml(invoice.payUrl)}" style="display:inline-block;background:#8a3a12;color:#fff7ec;font:700 14px/1 Helvetica,Arial,sans-serif;text-decoration:none;padding:14px 24px;border-radius:999px;">Pay online</a></td></tr>`
    : "";

  const allPaymentLinks = invoice.paymentLinks ?? [];
  const otherOnline = allPaymentLinks
    .filter((link) => link.url && link.url !== invoice.payUrl)
    .slice(0, 4);
  const manualMethods = allPaymentLinks.filter((link) => !link.url).slice(0, 4);
  const otherOnlineHtml =
    otherOnline.length > 0
      ? `<tr><td style="padding:14px 32px 0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#6b5a49;">Other online options: ${otherOnline
          .map(
            (link) =>
              `<a href="${escapeHtml(link.url)}" style="color:#8a3a12;">${escapeHtml(link.name)}</a>`,
          )
          .join(" · ")}</td></tr>`
      : "";
  const manualHtml =
    manualMethods.length > 0
      ? `<tr><td style="padding:10px 32px 0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#6b5a49;">Also accepted: ${manualMethods
          .map((link) => escapeHtml(link.name))
          .join(" · ")}. Details are on the invoice page.</td></tr>`
      : "";

  const html = shell(
    `Invoice ${invoice.id}`,
    `<tr><td style="padding:30px 32px 0;">
      <p style="margin:0;font:700 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8a5a2b;">Invoice ${escapeHtml(invoice.id)}</p>
      <h1 style="margin:10px 0 0;font:400 28px/1.2 Georgia,serif;color:#2a1a14;">Roof work, ${escapeHtml(invoice.name.split(" ")[0] || "there")}.</h1>
      <p style="margin:12px 0 0;font:400 15px/1.7 Helvetica,Arial,sans-serif;color:#5c4b3d;">Due ${escapeHtml(invoice.dueDate)}. View, print or pay the invoice from the link below.</p>
    </td></tr>
    <tr><td style="padding:24px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <th style="padding:0 0 8px;text-align:left;font:700 10px/1.4 Helvetica,Arial,sans-serif;color:#8a7a68;text-transform:uppercase;letter-spacing:.08em;">Description</th>
      <th style="padding:0 0 8px;text-align:center;font:700 10px/1.4 Helvetica,Arial,sans-serif;color:#8a7a68;text-transform:uppercase;letter-spacing:.08em;">Qty</th>
      <th style="padding:0 0 8px;text-align:right;font:700 10px/1.4 Helvetica,Arial,sans-serif;color:#8a7a68;text-transform:uppercase;letter-spacing:.08em;">Rate</th>
      <th style="padding:0 0 8px;text-align:right;font:700 10px/1.4 Helvetica,Arial,sans-serif;color:#8a7a68;text-transform:uppercase;letter-spacing:.08em;">Amount</th>
    </tr>${lines}</table></td></tr>
    <tr><td style="padding:16px 32px 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-left:auto;max-width:280px;">
        <tr><td style="padding:4px 0;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#6b5a49;">Subtotal</td><td style="padding:4px 0;text-align:right;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#2a1a14;">${money(invoice.subtotal)}</td></tr>
        <tr><td style="padding:4px 0;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#6b5a49;">Tax (${invoice.taxRate}%)</td><td style="padding:4px 0;text-align:right;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#2a1a14;">${money(invoice.tax)}</td></tr>
        ${invoice.deposit ? `<tr><td style="padding:4px 0;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#6b5a49;">Deposit paid</td><td style="padding:4px 0;text-align:right;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#2a1a14;">−${money(invoice.deposit)}</td></tr>` : ""}
        <tr><td style="padding:10px 0 0;border-top:1px solid #d9c3a5;font:700 15px/1.5 Helvetica,Arial,sans-serif;color:#2a1a14;">Total due</td><td style="padding:10px 0 0;border-top:1px solid #d9c3a5;text-align:right;font:400 22px/1.2 Georgia,serif;color:#2a1a14;">${money(invoice.total)}</td></tr>
      </table>
    </td></tr>
    ${payButton}
    ${otherOnlineHtml}
    ${manualHtml}
    <tr><td style="padding:22px 32px 0;"><p style="margin:0;font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#6b5a49;word-break:break-all;">View or print: <a href="${escapeHtml(publicUrl)}" style="color:#8a3a12;">${escapeHtml(publicUrl)}</a></p></td></tr>`,
  );

  const text = [
    `${siteConfig.company.name} — invoice ${invoice.id}`,
    `For ${invoice.name}`,
    `Due ${invoice.dueDate}`,
    "",
    ...invoice.lineItems.map(
      (item) =>
        `${item.description} — ${item.quantity} × ${money(item.unitPrice)} = ${money(item.quantity * item.unitPrice)}`,
    ),
    "",
    `Subtotal: ${money(invoice.subtotal)}`,
    `Tax (${invoice.taxRate}%): ${money(invoice.tax)}`,
    ...(invoice.deposit ? [`Deposit paid: -${money(invoice.deposit)}`] : []),
    `Total due: ${money(invoice.total)}`,
    "",
    `View or print: ${publicUrl}`,
    ...(invoice.payUrl ? [`Pay online: ${invoice.payUrl}`] : []),
    ...(otherOnline.length > 0
      ? [
          `Other online options: ${otherOnline.map((link) => `${link.name} — ${link.url}`).join(" | ")}`,
        ]
      : []),
    ...(manualMethods.length > 0
      ? [`Also accepted: ${manualMethods.map((link) => link.name).join(", ")}`]
      : []),
  ].join("\n");

  return { html, text, subject: `Invoice ${invoice.id} — ${money(invoice.total)} due` };
}
