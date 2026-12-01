import { createFileRoute } from "@tanstack/react-router";
import { adminLogin } from "@/server/api";

export const Route = createFileRoute("/api/admin/login")({
  server: {
    handlers: {
      POST: ({ request }) => adminLogin(request),
    },
  },
});
