import { createFileRoute } from "@tanstack/react-router";
import { leadPatch } from "@/server/api";

export const Route = createFileRoute("/api/leads/$id")({
  server: {
    handlers: {
      PATCH: ({ request, params }) => leadPatch(request, params.id),
    },
  },
});
