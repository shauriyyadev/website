import { createFileRoute } from "@tanstack/react-router";
import { getServerEnv } from "@/server/env";

/**
 * Resend delivery webhook.
 *
 * `POST /api/resend/webhook` is the missing half of invoice email delivery:
 * Resend's send response only says it accepted the message. These signed events
 * say whether Gmail (or any other recipient) actually accepted, delayed,
 * rejected or complained about it.
 *
 * Configure in Resend Dashboard -> Webhooks:
 *   URL:    https://your-domain.com/api/resend/webhook
 *   Events: email.sent, email.delivered, email.delivery_delayed,
 *           email.bounced, email.complained, email.failed
 *
 * Replace the example host with the deployed `siteUrl` from
 * `src/config/site.config.ts`. Put the endpoint's `whsec_...` signing secret in
 * RESEND_WEBHOOK_SECRET. The raw body is verified before it is parsed, as
 * required by Svix.
 */

type ResendWebhookEvent = {
  type?: string;
  created_at?: string;
  data?: {
    email_id?: string;
    message_id?: string;
    from?: string;
    to?: string[];
    subject?: string;
    tags?: Record<string, string>;
    bounce?: {
      message?: string;
      subType?: string;
      type?: string;
    };
  };
};

const TRACKED_EVENTS = new Set([
  "email.sent",
  "email.delivered",
  "email.delivery_delayed",
  "email.bounced",
  "email.complained",
  "email.failed",
  "email.suppressed",
]);

function log(event: string, payload: Record<string, unknown>) {
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...payload }));
}

function base64ToBytes(value: string): Uint8Array {
  const standard = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = standard.padEnd(Math.ceil(standard.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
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
 * Svix signs `${id}.${timestamp}.${rawBody}` with the base64 part of the
 * `whsec_...` secret. Several `v1,...` signatures may be supplied during key
 * rotation; one valid signature is enough.
 */
async function verifyResendSignature(
  rawBody: string,
  id: string,
  timestamp: string,
  signatureHeader: string,
  secret: string,
): Promise<boolean> {
  const seconds = Number(timestamp);
  if (!id || !timestamp || !Number.isFinite(seconds)) return false;
  if (Math.abs(Date.now() / 1000 - seconds) > 300) return false;

  const encodedKey = secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret;
  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey(
      "raw",
      base64ToBytes(encodedKey),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
  } catch {
    return false;
  }

  const signedContent = `${id}.${timestamp}.${rawBody}`;
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signedContent));
  const expected = bytesToBase64(new Uint8Array(signature));

  return signatureHeader
    .split(/\s+/)
    .filter((item) => item.startsWith("v1,"))
    .map((item) => item.slice("v1,".length))
    .some((candidate) => constantTimeEqual(candidate, expected));
}

export const Route = createFileRoute("/api/resend/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = await getServerEnv("RESEND_WEBHOOK_SECRET");
        if (!secret) {
          log("resend.webhook.unconfigured", { reason: "RESEND_WEBHOOK_SECRET is empty" });
          return Response.json(
            { error: "RESEND_WEBHOOK_SECRET is not configured." },
            { status: 500 },
          );
        }

        const raw = await request.text();
        const id = request.headers.get("svix-id") ?? "";
        const timestamp = request.headers.get("svix-timestamp") ?? "";
        const signature = request.headers.get("svix-signature") ?? "";

        if (!(await verifyResendSignature(raw, id, timestamp, signature, secret))) {
          log("resend.webhook.rejected", { id, timestamp });
          return Response.json({ error: "Invalid signature." }, { status: 401 });
        }

        let event: ResendWebhookEvent;
        try {
          event = JSON.parse(raw) as ResendWebhookEvent;
        } catch {
          log("resend.webhook.invalid_json", { id });
          return Response.json({ error: "Invalid JSON." }, { status: 400 });
        }

        const type = event.type ?? "unknown";
        const data = event.data ?? {};
        const tags = data.tags ?? {};

        // Acknowledge everything we verified so Resend stops retrying.
        if (!TRACKED_EVENTS.has(type)) {
          log("resend.webhook.ignored", { deliveryId: id, type });
          return Response.json({ received: true, ignored: type }, { status: 200 });
        }

        log("resend.email_event", {
          deliveryId: id,
          type,
          createdAt: event.created_at,
          emailId: data.email_id,
          messageId: data.message_id,
          to: data.to ?? [],
          from: data.from,
          subject: data.subject,
          source: tags["source"],
          invoiceId: tags["invoice_id"],
          bounce: data.bounce,
        });

        return Response.json({ received: true }, { status: 200 });
      },
    },
  },
});
