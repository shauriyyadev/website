import { createFileRoute } from "@tanstack/react-router";
import { invoicesResponse } from "@/server/admin-api";

/** Backwards-compatible alias for the spec-named `/api/invoices`. */
export const Route = createFileRoute("/api/admin/invoices")({
  server: {
    handlers: {
      POST: ({ request }) => invoicesResponse(request),
    },
  },
});
