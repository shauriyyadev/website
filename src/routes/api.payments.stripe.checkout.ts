import { createFileRoute } from "@tanstack/react-router";
import { stripeCheckoutPost } from "@/server/api";

/**
 * `POST /api/payments/stripe/checkout`
 *
 * Public endpoint used by the printable invoice. It accepts an invoice id and
 * returns a Stripe-hosted Checkout URL. Amounts come from the stored invoice,
 * never from the browser.
 */
export const Route = createFileRoute("/api/payments/stripe/checkout")({
  server: {
    handlers: {
      POST: ({ request }) => stripeCheckoutPost(request),
    },
  },
});
