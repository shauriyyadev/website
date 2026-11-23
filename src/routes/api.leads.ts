import { createFileRoute } from "@tanstack/react-router";
import { leadsResponse } from "@/server/admin-api";

/** Spec-named endpoint behind `/admin/leads`; `/api/admin/leads` is an alias. */
export const Route = createFileRoute("/api/leads")({
  server: {
    handlers: {
      GET: () => leadsResponse(),
    },
  },
});
