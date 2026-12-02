/**
 * Optional dynamic Stripe Checkout.
 *
 * Hosted Payment Links in `site.config.ts` need no server code, which is the
 * right default for a template. When a contractor puts `STRIPE_SECRET_KEY` in
 * the environment, this module can create a Checkout Session for the exact
 * invoice balance instead. No card data ever reaches this server.
 *
 * The integration talks to Stripe's REST API directly instead of pulling in the
 * SDK, keeping the dependency tree small. Stripe Dashboard controls the enabled
 * payment methods because `payment_method_types` is deliberately omitted: cards,
 * Apple Pay, Google Pay and ACH then follow the account's US settings.
 */
import { getServerEnv } from "@/server/env";
import type { Invoice } from "@/server/store";

const STRIPE_CHECKOUT_ENDPOINT = "https://api.stripe.com/v1/checkout/sessions";
const SIGNATURE_TOLERANCE_SECONDS = 300;

export async function stripeCheckoutConfigured(): Promise<boolean> {
  return Boolean(await getServerEnv("STRIPE_SECRET_KEY"));
}

export type StripeCheckoutResult =
  { ok: true; id: string; url: string } | { ok: false; reason: string };

export async function createStripeCheckoutSession(
  invoice: Invoice,
  origin: string,
): Promise<StripeCheckoutResult> {
  const secret = await getServerEnv("STRIPE_SECRET_KEY");
  if (!secret) return { ok: false, reason: "STRIPE_SECRET_KEY is not configured." };

  const cents = Math.round(invoice.total * 100);
  if (!Number.isFinite(cents) || cents < 50) {
    return { ok: false, reason: "Stripe requires a balance of at least $0.50." };
  }

  const invoicePath = `/invoice/${encodeURIComponent(invoice.id)}`;
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${origin}${invoicePath}?payment=success`);
  params.set("cancel_url", `${origin}${invoicePath}?payment=cancelled`);
  params.set("customer_email", invoice.email);
  params.set("client_reference_id", invoice.id);
  params.set("metadata[invoice_id]", invoice.id);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(cents));
  params.set(
    "line_items[0][price_data][product_data][name]",
    `Invoice ${invoice.id} — ${invoice.service}`,
  );
  params.set("payment_intent_data[description]", `Invoice ${invoice.id} — ${invoice.name}`);

  let response: Response;
  try {
    response = await fetch(STRIPE_CHECKOUT_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/x-www-form-urlencoded",
        // A fresh key per attempt lets the customer reopen checkout after a
        // cancellation instead of being handed a previously expired session.
        "Idempotency-Key": `invoice-${invoice.id}-${cents}-${Math.floor(Date.now() / 60_000)}`,
      },
      body: params.toString(),
    });
  } catch (cause) {
    return {
      ok: false,
      reason: cause instanceof Error ? cause.message : "Could not reach Stripe.",
    };
  }

  const body = (await response.json().catch(() => ({}))) as {
    id?: unknown;
    url?: unknown;
    error?: { message?: unknown };
  };

  if (!response.ok || typeof body.url !== "string" || typeof body.id !== "string") {
    const detail =
      typeof body.error?.message === "string"
        ? body.error.message
        : `Stripe returned HTTP ${response.status}.`;
    return { ok: false, reason: detail.slice(0, 300) };
  }

  return { ok: true, id: body.id, url: body.url };
}

function bytesToHex(bytes: Uint8Array): string {
  let output = "";
  for (const byte of bytes) output += byte.toString(16).padStart(2, "0");
  return output;
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;

  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= (left.charCodeAt(index) ^ right.charCodeAt(index)) & 0xff;
  }
  return diff === 0;
}

/**
 * Stripe signs `${timestamp}.${rawBody}` with HMAC-SHA256 using the raw
 * `whsec_...` secret, encoded as lowercase hex. The header can carry several
 * `v1` signatures while a secret is being rotated; one match is enough.
 */
export async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string,
): Promise<boolean> {
  let timestamp = "";
  const signatures: string[] = [];

  for (const part of signatureHeader.split(",")) {
    const trimmed = part.trim();
    const separator = trimmed.indexOf("=");
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator);
    const value = trimmed.slice(separator + 1);
    if (key === "t") timestamp = value;
    else if (key === "v1" && value) signatures.push(value);
  }

  const seconds = Number(timestamp);
  if (!timestamp || !Number.isFinite(seconds)) return false;
  if (Math.abs(Date.now() / 1000 - seconds) > SIGNATURE_TOLERANCE_SECONDS) return false;
  if (signatures.length === 0) return false;

  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
  } catch {
    return false;
  }

  const digest = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${rawBody}`),
  );
  const expected = bytesToHex(new Uint8Array(digest));

  return signatures.some((candidate) => constantTimeEqual(candidate, expected));
}
