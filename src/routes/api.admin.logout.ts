import { createFileRoute } from "@tanstack/react-router";
import { adminLogout } from "@/server/api";

export const Route = createFileRoute("/api/admin/logout")({
  server: {
    handlers: {
      POST: () => adminLogout(),
    },
  },
});
