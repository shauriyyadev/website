import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, RefreshCw } from "lucide-react";
import { AdminButton, AdminError, AdminShell } from "@/components/admin-shell";

/**
 * `/admin/pixels` — what the pixel fired, newest first.
 *
 * Whop's event stream is merged with the local mirror of `whop.track`
 * (`POST /api/track`): the first is the real analytics record, the second makes
 * the page useful within seconds instead of after Whop's ingestion delay.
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
      { title: "Pixel & tracking events · Vanguard Roofing (internal)" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: PixelsPage,
});

function eventTone(name: string): string {
  const gray = "border-border bg-secondary text-secondary-foreground";
  if (name.startsWith("pixel.page") || name.startsWith("page.store")) return gray;
  if (name.includes("checkout") || name.includes("deposit")) {
    return "border-[oklch(0.78_0.1_70/50%)] bg-[oklch(0.97_0.04_80)] text-[oklch(0.4_0.1_60)]";
  }
  if (name.includes("invoice") || name.includes("paid")) {
    return "border-[oklch(0.74_0.1_155/45%)] bg-[oklch(0.96_0.035_158)] text-[oklch(0.36_0.09_158)]";
  }
  if (name.includes("identify") || name.includes("lead") || name.includes("estimate")) {
    return "border-[oklch(0.72_0.1_250/45%)] bg-[oklch(0.96_0.025_250)] text-[oklch(0.36_0.1_255)]";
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

function PixelsPage() {
  const [items, setItems] = useState<PixelEvent[]>([]);
  const [checkedAt, setCheckedAt] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    setError(null);

    try {
      const response = await fetch("/api/pixels", { cache: "no-store" });
      const body = (await response.json()) as {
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

  return (
    <AdminShell
      title="Pixel & tracking events"
      subtitle={
        <>
          Last 24 hours, most recent first. Whop&apos;s ingestion takes ~45–60s, so a visit from
          just now may not show up yet.
          {checkedAt ? (
            <span className="mt-1 block text-[0.6875rem] text-muted-foreground/80">
              Checked at {formatTime(checkedAt)}
            </span>
          ) : null}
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
      {error ? <AdminError>{error}</AdminError> : null}

      <div className="mt-1 overflow-x-auto rounded-xl border border-border/80 bg-card">
        <table className="w-full border-collapse text-left sm:min-w-[34rem]">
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
            {items.map((event) => (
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
                  {/* Narrow screens cannot fit four columns, so the page and
                      value ride under the event pill instead of scrolling. */}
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
            {state === "ready" && items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center">
                  {" "}
                  <p className="text-sm font-bold">No events yet.</p>
                  <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
                    Visit the site and open a service card, then refresh. Every{" "}
                    <code>whop.track</code> call is mirrored here immediately.
                  </p>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {state === "loading" && items.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-[0.75rem] text-muted-foreground">
          <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> Reading Whop&apos;s
          event stream…
        </p>
      ) : null}
    </AdminShell>
  );
}
