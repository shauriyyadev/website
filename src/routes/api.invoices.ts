import { createFileRoute } from "@tanstack/react-router";
import { invoicesResponse } from "@/server/admin-api";

/** Spec-named endpoint behind `/admin/invoices`; `/api/admin/invoices` is an alias. */
export const Route = createFileRoute("/api/invoices")({
  server: {
    handlers: {
      POST: ({ request }) => invoicesResponse(request),
    },
  },
});
