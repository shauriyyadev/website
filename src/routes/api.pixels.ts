import { createFileRoute } from "@tanstack/react-router";
import { eventsGet } from "@/server/api";

/** Backwards-compatible alias for the conversion events feed. */
export const Route = createFileRoute("/api/pixels")({
  server: {
    handlers: {
      GET: ({ request }) => eventsGet(request),
    },
  },
});
