import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, RefreshCw } from "lucide-react";
import { AdminButton, AdminError, AdminShell } from "@/components/admin-shell";

/**
 * `/admin/leads` — every estimate request, newest first.
 *
 * The brief's Leads API was retired in November 2026, so `/api/leads` tries it
 * once and then reads the people and joined members Whop migrated it to. Those
 * durable records are merged with requests this server recorded. The badge
 * colour is chosen from the requested service, not from the source.
 */

type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  address: string;
  createdAt: string;
};

export const Route = createFileRoute("/admin/leads")({
  head: () => ({
    meta: [
      { title: "Leads tracking · Vanguard Roofing (internal)" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: LeadsPage,
});

function serviceTone(service: string): string {
  const value = service.toLowerCase();
  if (value.includes("inspection"))
    return "border-[oklch(0.72_0.1_240/45%)] bg-[oklch(0.96_0.02_240)]";
  if (value.includes("replac")) return "border-[oklch(0.75_0.11_70/45%)] bg-[oklch(0.97_0.04_80)]";
  if (value.includes("repair")) return "border-[oklch(0.74_0.1_40/45%)] bg-[oklch(0.97_0.03_55)]";
  return "";
}

function shortId(id: string): string {
  return id.length > 22 ? `${id.slice(0, 22)}…` : id;
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function LeadsPage() {
  const [items, setItems] = useState<Lead[]>([]);
  const [checkedAt, setCheckedAt] = useState<string>("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    setError(null);

    try {
      const response = await fetch("/api/leads", { cache: "no-store" });
      const body = (await response.json()) as {
        items?: Lead[];
        checkedAt?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(body.error ?? "Could not load leads.");

      setItems(body.items ?? []);
      setCheckedAt(body.checkedAt ?? new Date().toISOString());
      setState("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setState("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminShell
      title="Leads"
      subtitle={
        <>
          Every estimate request submitted through the site, pulled live from the Whop Leads API.
          <span className="mt-1 block text-[0.6875rem] text-muted-foreground/80">
            Whop retired that endpoint in November 2026; this reads the people and member records it
            migrated to, merged with requests this server recorded. Whop&apos;s records survive a
            restart, the small server log does not.
          </span>
        </>
      }
      actions={
        <AdminButton onClick={() => void load()} disabled={state === "loading"}>
          {state === "loading" ? (
            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          Refresh
        </AdminButton>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
        <p>
          {items.length} lead{items.length === 1 ? "" : "s"}
        </p>
        {checkedAt ? <p>Checked at {formatWhen(checkedAt)}</p> : null}
      </div>

      {error ? <AdminError>{error}</AdminError> : null}

      {state === "ready" && items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
          <p className="text-sm font-bold">No leads yet.</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
            Submit the estimate form on the site, then refresh. Anonymous requests reach the local
            log even when Whop has no lead object for them.
          </p>
        </div>
      ) : null}

      <ul className="mt-4 space-y-3">
        {items.map((lead) => (
          <li
            key={lead.id}
            className="rounded-xl border border-border/80 bg-card p-5 shadow-[0_16px_34px_-32px_oklch(0.21_0.058_27/40%)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[0.9375rem] font-bold">{lead.name}</p>
                <p className="mt-0.5 break-words text-[0.8125rem] text-muted-foreground">
                  {lead.email}
                  {lead.phone ? <span> • {lead.phone}</span> : null}
                </p>
              </div>
              <p className="shrink-0 text-[0.6875rem] text-muted-foreground">
                {formatWhen(lead.createdAt)}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-semibold ${
                  serviceTone(lead.service) ||
                  "border-border bg-secondary text-secondary-foreground"
                }`}
              >
                {lead.service}
              </span>{" "}
              {lead.address ? (
                <span className="text-[0.75rem] text-muted-foreground">
                  Address: {lead.address}
                </span>
              ) : null}
            </div>

            <div className="mt-4 border-t border-border/70 pt-3">
              <code className="text-[0.625rem] text-muted-foreground">{shortId(lead.id)}</code>
            </div>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
