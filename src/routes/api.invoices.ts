import { createFileRoute } from "@tanstack/react-router";
import { invoicesGet, invoicesPost } from "@/server/api";

export const Route = createFileRoute("/api/invoices")({
  server: {
    handlers: {
      GET: ({ request }) => invoicesGet(request),
      POST: ({ request }) => invoicesPost(request),
    },
  },
});
