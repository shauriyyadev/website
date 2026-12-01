import { createFileRoute } from "@tanstack/react-router";
import { eventsGet, eventsPost } from "@/server/api";

export const Route = createFileRoute("/api/events")({
  server: {
    handlers: {
      GET: ({ request }) => eventsGet(request),
      POST: ({ request }) => eventsPost(request),
    },
  },
});
