import { createFileRoute } from "@tanstack/react-router";
import { leadsResponse } from "@/server/admin-api";

/** Backwards-compatible alias for the spec-named `/api/leads`. */
export const Route = createFileRoute("/api/admin/leads")({
  server: {
    handlers: {
      GET: () => leadsResponse(),
    },
  },
});
