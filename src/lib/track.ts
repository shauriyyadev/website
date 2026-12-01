/**
 * First-party conversion events.
 *
 * Fire-and-forget by design: analytics must never block a call, a quote or a
 * form submission. The admin events table reads the same records.
 */
export type TrackEventName =
  | "page_view"
  | "emergency_call_clicked"
  | "calculator_completed"
  | "estimate_requested"
  | "service_viewed"
  | "invoice_created";

export function trackEvent(name: TrackEventName | string, page?: string, value?: string): void {
  if (typeof window === "undefined") return;

  const payload = {
    name,
    page: page || window.location.pathname,
    value: value || "",
  };

  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics is never allowed to break the page.
  }
}

export function trackCall(source: string): void {
  trackEvent("emergency_call_clicked", window.location.pathname, source);
}
