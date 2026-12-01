import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarClock,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Loader2,
  Trophy,
  UserRound,
} from "lucide-react";
import { AdminButton, AdminError, AdminPage } from "@/components/admin-shell";
import { siteConfig } from "@/config/site.config";

/**
 * `/admin/leads` — the single inbox for every estimate request.
 *
 * The status dropdown writes straight through to `PATCH /api/leads/:id`, so a
 * refresh proves the change persisted. The invoice action carries the lead id
 * into the invoice form, which fills the customer block in one click.
 */

const LEAD_STATUSES = [
  "New Lead",
  "Inspection Scheduled",
  "Quote Sent",
  "Job Won",
  "Closed",
] as const;

type LeadStatus = (typeof LEAD_STATUSES)[number];

type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  service: string;
  urgency: string;
  notes: string;
  estimateRange: string;
  source: string;
  page: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
};

export const Route = createFileRoute("/admin/leads")({
  head: () => ({
    meta: [
      { title: `Leads · ${siteConfig.company.name}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: LeadsPage,
});

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function statusTone(status: LeadStatus): string {
  if (status === "Job Won") return "border-[oklch(0.72_0.1_155/45%)] bg-[oklch(0.96_0.035_158)] text-[oklch(0.36_0.09_158)]";
  if (status === "Closed") return "border-border bg-secondary text-secondary-foreground";
  if (status === "Quote Sent") return "border-[oklch(0.75_0.11_70/45%)] bg-[oklch(0.97_0.04_80)] text-[oklch(0.43_0.1_65)]";
  if (status === "Inspection Scheduled") return "border-[oklch(0.72_0.1_240/45%)] bg-[oklch(0.96_0.02_240)] text-[oklch(0.38_0.1_245)]";
  return "border-[oklch(0.74_0.1_40/45%)] bg-[oklch(0.97_0.03_55)] text-[oklch(0.42_0.13_40)]";
}

function LeadsPage() {
  const [items, setItems] = useState<Lead[]>([]);
  const [checkedAt, setCheckedAt] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setState("loading");
    setError(null);

    try {
      const response = await fetch("/api/leads", { cache: "no-store" });
      const body = (await response.json().catch(() => ({}))) as {
        items?: Lead[];
        checkedAt?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(body.error ?? "Could not load leads. Sign in again if the session expired.");
      }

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

  const counts = useMemo(
    () => ({
      total: items.length,
      fresh: items.filter((lead) => lead.status === "New Lead").length,
      scheduled: items.filter((lead) => lead.status === "Inspection Scheduled").length,
      won: items.filter((lead) => lead.status === "Job Won").length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;

    return items.filter((lead) =>
      [lead.name, lead.email, lead.phone, lead.address, lead.service]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [items, query]);

  async function updateStatus(lead: Lead, status: LeadStatus) {
    if (status === lead.status || savingId) return;

    const previous = lead.status;
    setSavingId(lead.id);
    setError(null);
    setItems((current) =>
      current.map((item) => (item.id === lead.id ? { ...item, status } : item)),
    );

    try {
      const response = await fetch(`/api/leads/${encodeURIComponent(lead.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not save that status.");
    } catch (cause) {
      setItems((current) =>
        current.map((item) => (item.id === lead.id ? { ...item, status: previous } : item)),
      );
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSavingId("");
    }
  }

  return (
    <AdminPage
      title="Leads"
      subtitle={
        <>
          Every estimate request from the website, newest first. Move a lead through the pipeline
          with the status menu; the change is written to{" "}
          <code className="text-foreground">data/db.json</code> immediately.
        </>
      }
      actions={
        <AdminButton onClick={() => void load(true)} disabled={state === "loading"}>
          {state === "loading" ? (
            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          Refresh
        </AdminButton>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total leads", value: counts.total, note: "All time", icon: UserRound },
          { label: "Needs action", value: counts.fresh, note: "New, untouched", icon: Search },
          {
            label: "Scheduled",
            value: counts.scheduled,
            note: "Inspection booked",
            icon: CalendarClock,
          },
          { label: "Jobs won", value: counts.won, note: "Signed work", icon: Trophy },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-border/80 bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.625rem] font-bold uppercase tracking-[0.13em] text-muted-foreground">
                {kpi.label}
              </p>
              <kpi.icon className="h-4 w-4 text-copper/70" />
            </div>
            <p className="numeral mt-3 text-[2rem] font-semibold leading-none">{kpi.value}</p>
            <p className="mt-1.5 text-[0.6875rem] text-muted-foreground">{kpi.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <label className="flex w-full max-w-xs items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, phone, address…"
            className="w-full bg-transparent text-[0.75rem] outline-none placeholder:text-muted-foreground/70"
          />
        </label>
        <p className="text-[0.6875rem] text-muted-foreground">
          {filtered.length} of {items.length} lead{items.length === 1 ? "" : "s"}
          {checkedAt ? ` · checked ${formatWhen(checkedAt)}` : ""}
        </p>
      </div>

      {error ? <AdminError>{error}</AdminError> : null}

      {state === "ready" && items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <p className="text-sm font-bold">The inbox is empty.</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
            Submit the estimate form on the public site, then refresh. Every submission is stored as
            a lead and fires an <code>estimate_requested</code> event.
          </p>
          <a href="/#estimate" className="btn-copper mt-5 !py-2.5 text-[0.75rem]">
            Open the estimate form <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : null}

      {state === "loading" && items.length === 0 ? (
        <p className="mt-6 flex items-center gap-2 text-[0.75rem] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading the lead inbox…
        </p>
      ) : null}

      <div className="mt-4 space-y-3">
        {filtered.map((lead) => (
          <article
            key={lead.id}
            className="rounded-xl border border-border/80 bg-card p-5 shadow-[0_16px_34px_-32px_oklch(0.21_0.058_27/40%)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[0.9375rem] font-bold">{lead.name}</h2>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.625rem] font-bold ${statusTone(lead.status)}`}
                  >
                    {lead.status}
                  </span>
                  {lead.urgency.toLowerCase().includes("emergency") ? (
                    <span className="inline-flex items-center rounded-full bg-[oklch(0.52_0.21_28)] px-2.5 py-0.5 text-[0.625rem] font-bold text-paper">
                      24/7 emergency
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 break-words text-[0.8125rem] text-muted-foreground">
                  {lead.email || "No email"}
                  {lead.phone ? (
                    <>
                      {" · "}
                      <a
                        href={`tel:${lead.phone.replace(/[^0-9+]/g, "")}`}
                        className="font-semibold text-copper hover:underline"
                      >
                        {lead.phone}
                      </a>
                    </>
                  ) : null}
                </p>
              </div>
              <p className="shrink-0 text-[0.6875rem] text-muted-foreground">
                {formatWhen(lead.createdAt)}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-[0.75rem]">
              <span className="inline-flex items-center rounded-full border border-border bg-cream px-2.5 py-0.5 font-semibold">
                {lead.service}
              </span>
              {lead.estimateRange ? (
                <span className="numeral rounded-full border border-copper/30 bg-copper-soft/50 px-2.5 py-0.5 font-bold text-copper-soft-foreground">
                  {lead.estimateRange}
                </span>
              ) : null}
              <span className="text-muted-foreground">{lead.source} · {lead.page}</span>
            </div>

            {lead.address ? (
              <p className="mt-3 flex items-start gap-2 text-[0.75rem] leading-relaxed text-muted-foreground">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-copper/70" /> {lead.address}
              </p>
            ) : null}

            {lead.notes ? (
              <p className="mt-2 rounded-lg bg-cream/70 px-3.5 py-2.5 text-[0.75rem] leading-relaxed text-foreground/80">
                “{lead.notes}”
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border/70 pt-3">
              <label className="flex items-center gap-2 text-[0.6875rem] font-bold text-muted-foreground">
                Status
                <select
                  value={lead.status}
                  disabled={savingId === lead.id}
                  onChange={(event) =>
                    void updateStatus(lead, event.target.value as LeadStatus)
                  }
                  className="field !h-9 !w-auto !py-0 !text-[0.75rem] font-semibold"
                >
                  {LEAD_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                {savingId === lead.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-copper" />
                ) : null}
              </label>

              <Link
                to="/admin/invoices"
                search={{ lead: lead.id }}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[0.6875rem] font-bold text-paper transition-colors hover:bg-ink-2"
              >
                Create invoice <ArrowRight className="h-3 w-3" />
              </Link>

              {lead.phone ? (
                <a
                  href={`tel:${lead.phone.replace(/[^0-9+]/g, "")}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-[0.6875rem] font-bold text-foreground/75 transition-colors hover:border-copper/50 hover:text-copper"
                >
                  <Phone className="h-3 w-3" /> Call
                </a>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      {state === "ready" && items.length > 0 && filtered.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border bg-card px-5 py-8 text-center text-[0.8125rem] text-muted-foreground">
          No leads match “{query}”.
        </p>
      ) : null}
    </AdminPage>
  );
}
