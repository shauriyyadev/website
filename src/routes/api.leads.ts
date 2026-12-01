import { createFileRoute } from "@tanstack/react-router";
import { leadsGet, leadsPost } from "@/server/api";

export const Route = createFileRoute("/api/leads")({
  server: {
    handlers: {
      GET: ({ request }) => leadsGet(request),
      POST: ({ request }) => leadsPost(request),
    },
  },
});
