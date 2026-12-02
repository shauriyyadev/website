import { createFileRoute } from "@tanstack/react-router";
import { stripeWebhookPost } from "@/server/api";

/**
 * `POST /api/payments/stripe/webhook`
 *
 * Stripe Dashboard -> Developers -> Webhooks. Subscribe to
 * `checkout.session.completed` and `checkout.session.async_payment_succeeded`,
 * then put the endpoint's `whsec_...` secret in `STRIPE_WEBHOOK_SECRET`.
 *
 * The raw body is verified before it is parsed; never add a body parser in
 * front of this route.
 */
export const Route = createFileRoute("/api/payments/stripe/webhook")({
  server: {
    handlers: {
      POST: ({ request }) => stripeWebhookPost(request),
    },
  },
});
