import { createFileRoute } from "@tanstack/react-router";
import { pixelsResponse } from "@/server/admin-api";

/** Spec-named endpoint behind `/admin/pixels`; `/api/admin/pixels` is an alias. */
export const Route = createFileRoute("/api/pixels")({
  server: {
    handlers: {
      GET: () => pixelsResponse(),
    },
  },
});
