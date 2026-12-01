import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin-shell";
import { siteConfig } from "@/config/site.config";

/**
 * Layout for every `/admin` page.
 *
 * Keeping the auth check here means child routes — and their data fetches —
 * never mount until the signed cookie is present.
 */
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: `Office · ${siteConfig.company.name}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}
