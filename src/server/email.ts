/**
 * Transactional email, sent with Resend.
 *
 * Two flows use this: the estimate form sends the buyer a copy of what they
 * asked for (with a BCC to the business), and the internal `/admin/invoices`
 * app sends the branded invoice with its amount and live checkout link.
 *
 * Deliberately dependency-free — Resend is a single JSON POST, so there is no
 * SDK to keep in step with, and no key ever reaches the browser.
 *
 * Configuration (app secrets, never `VITE_`-prefixed):
 *
 *   RESEND_API_KEY        re_…   from https://resend.com/api-keys
 *   ESTIMATE_FROM_EMAIL   "Vanguard Roofing <hello@yourdomain.com>"
 *                         the domain must be verified in Resend; without it,
 *                         `onboarding@resend.dev` only delivers to your own
 *                         Resend account address
 *   ESTIMATE_NOTIFY_EMAIL you@gmail.com — BCC on every submission
 *
 * Docs: https://resend.com/docs/api-reference/emails/send-email
 */
import { getServerEnv } from "@/server/env";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "Vanguard Roofing <onboarding@resend.dev>";

export type EmailMessage = {
  to: string;
  bcc?: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Resend tags appear on delivery webhooks, so invoice events can be traced. */
  tags?: Record<string, string>;
};

export type EmailResult =
  | { status: "sent"; id: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; reason: string };

/**
 * Sends one message. Never throws: a mail outage must not lose a lead, so the
 * caller gets a status and decides what to tell the visitor.
 */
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

/** Where a submission notification should be copied, if configured. */
export async function getNotifyAddress(): Promise<string | undefined> {
  const value = (await getServerEnv("ESTIMATE_NOTIFY_EMAIL"))?.trim();
  return value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : undefined;
}

export type EstimateEmailInput = {
  name: string;
  email: string;
  phone: string;
  address: string;
  service: string;
  notes: string;
  reference: string;
  invoice?: { number: string; amount: string; due: string } | null;
  inspectionUrl: string;
};

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * The confirmation email. Table-based layout with inline styles because that is
 * still the only thing every mail client agrees on.
 */
export function renderEstimateEmail(input: EstimateEmailInput) {
  const rows: Array<[string, string]> = [
    ["Service", input.service || "Not sure yet — help me decide"],
    ...(input.address ? ([["Property", input.address]] as Array<[string, string]>) : []),
    ...(input.phone ? ([["Phone", input.phone]] as Array<[string, string]>) : []),
  ];

  const details = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e6ded2;font:600 12px/1.4 Helvetica,Arial,sans-serif;color:#7a6a58;text-transform:uppercase;letter-spacing:.06em;width:34%;vertical-align:top;">${esc(label)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #e6ded2;font:400 15px/1.55 Georgia,serif;color:#2a1a14;vertical-align:top;">${esc(value)}</td>
        </tr>`,
    )
    .join("");

  const invoiceBlock = input.invoice
    ? `
      <tr><td style="padding:28px 32px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #d9c3a5;background:#fbf6ee;">
          <tr><td style="padding:20px 22px;">
            <p style="margin:0 0 6px;font:700 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#8a5a2b;">Invoice ${esc(input.invoice.number)}</p>
            <p style="margin:0;font:400 26px/1.2 Georgia,serif;color:#2a1a14;">${esc(input.invoice.amount)}</p>
            <p style="margin:8px 0 0;font:400 13px/1.6 Helvetica,Arial,sans-serif;color:#6b5a49;">
              Due ${esc(input.invoice.due)}. Whop emails the payable invoice separately — no card details are ever stored on this site.
            </p>
          </td></tr>
        </table>
      </td></tr>`
    : `
      <tr><td style="padding:28px 32px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #d9c3a5;background:#fbf6ee;">
          <tr><td style="padding:20px 22px;">
            <p style="margin:0 0 6px;font:400 15px/1.6 Georgia,serif;color:#2a1a14;">Want a fixed price before you commit?</p>
            <p style="margin:0 0 14px;font:400 13px/1.6 Helvetica,Arial,sans-serif;color:#6b5a49;">
              A $149 inspection covers the roof, attic and gutters, and the fee is credited back if you hire us.
            </p>
            <a href="${esc(input.inspectionUrl)}" style="display:inline-block;background:#8a3a12;color:#fff7ec;font:700 14px/1 Helvetica,Arial,sans-serif;text-decoration:none;padding:14px 22px;border-radius:999px;">Book the $149 inspection</a>
          </td></tr>
        </table>
      </td></tr>`;

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your estimate request</title></head>
<body style="margin:0;padding:24px 12px;background:#f3ece1;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ece1;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fffdf9;border:1px solid #e6ded2;">
        <tr><td style="padding:26px 32px;border-bottom:3px solid #2a1a14;">
          <p style="margin:0;font:600 17px/1.2 Georgia,serif;letter-spacing:.02em;color:#2a1a14;">VANGUARD ROOFING</p>
          <p style="margin:6px 0 0;font:400 12px/1.5 Helvetica,Arial,sans-serif;color:#8a7a68;">Licensed &amp; bonded · Springfield and surrounding counties</p>
        </td></tr>

        <tr><td style="padding:30px 32px 0;">
          <p style="margin:0;font:700 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8a5a2b;">Reference ${esc(input.reference)}</p>
          <h1 style="margin:10px 0 0;font:400 30px/1.2 Georgia,serif;color:#2a1a14;">We have your request, ${esc(input.name.split(" ")[0] || "there")}.</h1>
          <p style="margin:12px 0 0;font:400 15px/1.7 Helvetica,Arial,sans-serif;color:#5c4b3d;">
            A project manager reads every submission personally. You will hear from us within one business day with a plan for materials, timing and price.
          </p>
        </td></tr>

        <tr><td style="padding:24px 32px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${details}</table>
        </td></tr>

        ${
          input.notes
            ? `<tr><td style="padding:20px 32px 0;">
                 <p style="margin:0 0 6px;font:700 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7a6a58;">What you told us</p>
                 <p style="margin:0;font:400 14px/1.7 Georgia,serif;color:#2a1a14;">${esc(input.notes)}</p>
               </td></tr>`
            : ""
        }

        ${invoiceBlock}

        <tr><td style="padding:28px 32px 0;">
          <p style="margin:0;font:400 13px/1.7 Helvetica,Arial,sans-serif;color:#6b5a49;">
            Questions? Reply to this email or call
            <a href="tel:5550100199" style="color:#8a3a12;text-decoration:none;font-weight:700;">(555) 010-0199</a>,
            Mon–Sat, 7:30am–6:30pm.
          </p>
        </td></tr>

        <tr><td style="padding:24px 32px 30px;">
          <p style="margin:0;border-top:1px solid #e6ded2;padding-top:14px;font:400 11px/1.6 Helvetica,Arial,sans-serif;color:#8a7a68;">
            Vanguard Roofing LLC · License VR-517039<br>
            You are receiving this because you requested an estimate at vanguard-roofing.whop.site.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    `We have your request, ${input.name}.`,
    `Reference: ${input.reference}`,
    "",
    `Service: ${input.service || "Not sure yet"}`,
    ...(input.address ? [`Property: ${input.address}`] : []),
    ...(input.phone ? [`Phone: ${input.phone}`] : []),
    ...(input.notes ? ["", `What you told us: ${input.notes}`] : []),
    "",
    ...(input.invoice
      ? [
          `Invoice ${input.invoice.number} — ${input.invoice.amount}, due ${input.invoice.due}.`,
          "Whop emails the payable invoice separately.",
        ]
      : [`Book the $149 inspection: ${input.inspectionUrl}`]),
    "",
    "Questions? Reply to this email or call (555) 010-0199, Mon–Sat 7:30am–6:30pm.",
  ].join("\n");

  const subject = input.invoice
    ? `Your roof estimate request and invoice ${input.invoice.number}`
    : "Your roof estimate request — Vanguard Roofing";

  return { html, text, subject };
}
