import { createFileRoute } from "@tanstack/react-router";
import { pixelsResponse } from "@/server/admin-api";

/** Backwards-compatible alias for the spec-named `/api/pixels`. */
export const Route = createFileRoute("/api/admin/pixels")({
  server: {
    handlers: {
      GET: () => pixelsResponse(),
    },
  },
});
