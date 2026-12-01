import { createFileRoute } from "@tanstack/react-router";
import { invoiceGet, invoicePatch } from "@/server/api";

export const Route = createFileRoute("/api/invoices/$id")({
  server: {
    handlers: {
      GET: ({ request, params }) => invoiceGet(request, params.id),
      PATCH: ({ request, params }) => invoicePatch(request, params.id),
    },
  },
});
