import { createFileRoute } from "@tanstack/react-router";
import { getServerEnv } from "@/server/env";

/**
 * Whop webhook endpoint — the only trustworthy record that money moved.
 *
 * The browser redirect after a payment can be closed, spoofed or lost, so
 * nothing here trusts the client. Whop signs every delivery with Standard
 * Webhooks headers; we verify the raw body before looking at it.
 *
 * Configure in Whop Dashboard -> Webhooks:
 *   URL:    https://<your-domain>/api/whop/webhook
 *   Events: payment.succeeded  (add payment.failed if you want declines)
 *
 * Then put the endpoint's `ws_...` signing secret in WHOP_WEBHOOK_SECRET.
 */

type PaymentSucceededEvent = {
  id: string;
  type: string;
  timestamp: string;
  account_id?: string | null;
  data: {
    id: string;
    status: string;
    currency: string;
    subtotal?: number | null;
    total?: number | null;
    customer_email?: string | null;
    metadata?: Record<string, unknown> | null;
    created_at: string;
  };
};

function log(event: string, payload: Record<string, unknown>) {
  // Grep-able single line: these show up in the host's runtime logs.
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...payload }));
}

/**
 * Do whatever "a customer paid" means for the business.
 *
 * The default is a structured log line plus an optional forward to an
 * automation URL, which is enough to get an order into an inbox, a sheet or a
 * Slack channel without a database. Replace this with your own persistence.
 */
async function fulfil(event: PaymentSucceededEvent) {
  const payment = event.data;
  const order = {
    eventId: event.id,
    paymentId: payment.id,
    status: payment.status,
    currency: payment.currency,
    total: payment.total ?? payment.subtotal ?? null,
    email: payment.customer_email ?? null,
    plan: payment.metadata?.["plan"] ?? null,
    source: payment.metadata?.["source"] ?? null,
    paidAt: event.timestamp,
  };

  log("order.paid", order);

  const forwardTo = await getServerEnv("WHOP_ORDER_WEBHOOK_URL");
  if (!forwardTo) return;

  try {
    const response = await fetch(forwardTo, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    });
    if (!response.ok) {
      log("order.forward_failed", { paymentId: payment.id, status: response.status });
    }
  } catch (cause) {
    log("order.forward_error", {
      paymentId: payment.id,
      message: cause instanceof Error ? cause.message : String(cause),
    });
  }
}

export const Route = createFileRoute("/api/whop/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = await getServerEnv("WHOP_WEBHOOK_SECRET");
        if (!secret) {
          log("webhook.unconfigured", { reason: "WHOP_WEBHOOK_SECRET is empty" });
          // 500 so Whop retries once the secret is set, instead of silently dropping sales.
          return Response.json({ error: "Webhook secret not configured." }, { status: 500 });
        }

        // The signature covers the exact bytes, so read text — never json().
        const raw = await request.text();
        const headers = Object.fromEntries(request.headers.entries());

        let event: PaymentSucceededEvent;
        try {
          const { unwrapWebhook } = await import("@whop/sdk/helpers");
          event = unwrapWebhook<PaymentSucceededEvent>(raw, { headers, key: secret });
        } catch (cause) {
          log("webhook.rejected", {
            message: cause instanceof Error ? cause.message : String(cause),
          });
          return Response.json({ error: "Invalid signature." }, { status: 401 });
        }

        // Acknowledge everything we verified, so Whop stops retrying.
        if (event.type === "payment.succeeded") {
          await fulfil(event);
          return Response.json({ received: true }, { status: 200 });
        }

        /*
         * Declines and invoice payments are not orders, but they are exactly what
         * you look for when a buyer says "I tried to pay and nothing happened".
         * Logging them puts the attempt in the runtime log next to the sale.
         */
        if (event.type === "payment.failed") {
          log("payment.failed", {
            paymentId: event.data.id,
            total: event.data.total ?? event.data.subtotal ?? null,
            email: event.data.customer_email ?? null,
            plan: event.data.metadata?.["plan"] ?? null,
          });
          return Response.json({ received: true }, { status: 200 });
        }

        if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
          log(event.type, {
            invoiceId: event.data.id,
            total: event.data.total ?? event.data.subtotal ?? null,
            email: event.data.customer_email ?? null,
          });
          return Response.json({ received: true }, { status: 200 });
        }

        return Response.json({ received: true, ignored: event.type }, { status: 200 });
      },
    },
  },
});
