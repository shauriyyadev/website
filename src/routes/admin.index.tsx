import { createFileRoute, redirect } from "@tanstack/react-router";

/** `/admin` has no dashboard of its own — land on the most-used tab. */
export const Route = createFileRoute("/admin/")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/leads" });
  },
});
