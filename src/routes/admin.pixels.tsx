import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  Calculator,
  FileText,
  Loader2,
  MousePointerClick,
  Phone,
  RefreshCw,
  SearchCheck,
  Users,
} from "lucide-react";
import { AdminButton, AdminError, AdminPage } from "@/components/admin-shell";
import { siteConfig } from "@/config/site.config";

/**
 * `/admin/pixels` — the first-party conversion stream.
 *
 * Every event is posted by `src/lib/track.ts` to `/api/events` and stored beside
 * leads and invoices. No third-party pixel is required, so the numbers survive
 * ad-blockers and work in local development.
 */

type PixelEvent = {
  id: string;
  name: string;
  page: string;
  value: string;
  createdAt: string;
};

export const Route = createFileRoute("/admin/pixels")({
  head: () => ({
    meta: [
      { title: `Events · ${siteConfig.company.name}` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: EventsPage,
});

function eventTone(name: string): string {
  const gray = "border-border bg-secondary text-secondary-foreground";
  if (name === "page_view") return gray;
  if (name === "estimate_requested") {
    return "border-[oklch(0.72_0.1_250/45%)] bg-[oklch(0.96_0.025_250)] text-[oklch(0.36_0.1_255)]";
  }
  if (name === "emergency_call_clicked") {
    return "border-[oklch(0.74_0.15_28/45%)] bg-[oklch(0.97_0.03_28)] text-[oklch(0.45_0.16_28)]";
  }
  if (name === "calculator_completed") {
    return "border-[oklch(0.75_0.11_70/45%)] bg-[oklch(0.97_0.04_80)] text-[oklch(0.43_0.1_65)]";
  }
  if (name === "invoice_created" || name === "invoice_paid") {
    return "border-[oklch(0.72_0.1_155/45%)] bg-[oklch(0.96_0.035_158)] text-[oklch(0.36_0.09_158)]";
  }
  if (name === "service_viewed") {
    return "border-[oklch(0.74_0.1_40/45%)] bg-[oklch(0.97_0.03_55)] text-[oklch(0.42_0.13_40)]";
  }
  return gray;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function EventsPage() {
  const [items, setItems] = useState<PixelEvent[]>([]);
  const [checkedAt, setCheckedAt] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setState("loading");
    setError(null);

    try {
      const response = await fetch("/api/events", { cache: "no-store" });
      const body = (await response.json().catch(() => ({}))) as {
        items?: PixelEvent[];
        checkedAt?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(body.error ?? "Could not load events.");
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

  const counts = useMemo(() => {
    const byName = (name: string) => items.filter((event) => event.name === name).length;
    const pageViews = byName("page_view");
    const estimates = byName("estimate_requested");
    return {
      total: items.length,
      pageViews,
      estimates,
      calls: byName("emergency_call_clicked"),
      calculators: byName("calculator_completed"),
      serviceViews: byName("service_viewed"),
      invoiceEvents: byName("invoice_created") + byName("invoice_paid"),
      conversion: pageViews > 0 ? (estimates / pageViews) * 100 : 0,
    };
  }, [items]);

  const visible = useMemo(
    () => (filter === "all" ? items : items.filter((event) => event.name === filter)),
    [filter, items],
  );

  const eventNames = useMemo(
    () => Array.from(new Set(items.map((event) => event.name))).sort(),
    [items],
  );

  return (
    <AdminPage
      title="Events"
      subtitle={
        <>
          The conversion stream from the public site, newest first. Events are first-party:{" "}
          <code className="text-foreground">trackEvent()</code> posts to{" "}
          <code className="text-foreground">/api/events</code> and the CRM keeps the last 1,000.
        </>
      }
      actions={
        <AdminButton onClick={() => void load(true)} disabled={state === "loading"}>
          {state === "loading" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Refresh
        </AdminButton>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "All events", value: counts.total, note: "Last 1,000 kept", icon: Activity },
          { label: "Page views", value: counts.pageViews, note: "Every route", icon: MousePointerClick },
          { label: "Estimate requests", value: counts.estimates, note: "Lead form submits", icon: Users },
          { label: "Emergency calls", value: counts.calls, note: "Tap-to-call clicks", icon: Phone },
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

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3">
          <Calculator className="h-4 w-4 text-copper" />
          <p className="text-[0.75rem] text-muted-foreground">
            <strong className="text-foreground">{counts.calculators}</strong> calculator completions
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3">
          <SearchCheck className="h-4 w-4 text-copper" />
          <p className="text-[0.75rem] text-muted-foreground">
            <strong className="text-foreground">{counts.serviceViews}</strong> service views
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3">
          <FileText className="h-4 w-4 text-copper" />
          <p className="text-[0.75rem] text-muted-foreground">
            <strong className="text-foreground">{counts.invoiceEvents}</strong> invoice events ·{" "}
            <strong className="text-foreground">{counts.conversion.toFixed(1)}%</strong> view→lead
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-[0.6875rem] font-bold text-muted-foreground">
          Show
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="field !h-9 !w-auto !py-0 !text-[0.75rem] font-semibold"
          >
            <option value="all">All events</option>
            {eventNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-[0.6875rem] text-muted-foreground">
          {visible.length} shown
          {checkedAt ? ` · checked ${formatTime(checkedAt)}` : ""}
        </p>
      </div>

      {error ? <AdminError>{error}</AdminError> : null}

      <div className="mt-4 overflow-x-auto rounded-xl border border-border/80 bg-card">
        <table className="w-full border-collapse text-left sm:min-w-[38rem]">
          <thead>
            <tr className="border-b border-border/80 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              <th scope="col" className="px-4 py-3 sm:px-5">
                Time
              </th>
              <th scope="col" className="px-4 py-3">
                Event
              </th>
              <th scope="col" className="hidden px-4 py-3 sm:table-cell">
                Page
              </th>
              <th scope="col" className="hidden px-4 py-3 text-right sm:table-cell sm:pr-5">
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((event) => (
              <tr
                key={event.id}
                className="border-b border-border/60 text-[0.75rem] last:border-b-0 hover:bg-cream/50"
              >
                <td className="whitespace-nowrap px-4 py-3 align-top text-muted-foreground sm:px-5">
                  {formatTime(event.createdAt)}
                </td>
                <td className="px-4 py-3 align-top">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-semibold ${eventTone(event.name)}`}
                  >
                    {event.name}
                  </span>
                  <p className="mt-1 break-all text-[0.625rem] text-muted-foreground sm:hidden">
                    <code>{event.page}</code>
                    {event.value ? <span> · {event.value}</span> : null}
                  </p>
                </td>
                <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
                  <code className="text-[0.6875rem]">{event.page}</code>
                </td>
                <td className="hidden whitespace-nowrap px-4 py-3 text-right text-muted-foreground sm:table-cell sm:pr-5">
                  {event.value || "—"}
                </td>
              </tr>
            ))}
            {state === "ready" && visible.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-12 text-center">
                  <p className="text-sm font-bold">
                    {items.length === 0 ? "No events yet." : "Nothing matches that filter."}
                  </p>
                  <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
                    {items.length === 0
                      ? "Visit the public site, scroll a service card, run the calculator or submit the estimate form, then refresh."
                      : "Choose “All events” to see the full stream."}
                  </p>
                  {items.length === 0 ? (
                    <a href="/" className="btn-copper mt-5 !py-2.5 text-[0.75rem]">
                      Open the website
                    </a>
                  ) : null}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {state === "loading" && items.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-[0.75rem] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading the conversion stream…
        </p>
      ) : null}

      <p className="mt-4 text-[0.6875rem] leading-relaxed text-muted-foreground">
        Required events: <code>page_view</code>, <code>emergency_call_clicked</code>,{" "}
        <code>calculator_completed</code>, <code>estimate_requested</code>,{" "}
        <code>service_viewed</code> and <code>invoice_created</code>.
      </p>
    </AdminPage>
  );
}
