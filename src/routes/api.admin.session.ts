import { createFileRoute } from "@tanstack/react-router";
import { adminSession } from "@/server/api";

export const Route = createFileRoute("/api/admin/session")({
  server: {
    handlers: {
      GET: ({ request }) => adminSession(request),
    },
  },
});
