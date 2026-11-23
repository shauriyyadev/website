/**
 * Whop pixel bridge.
 *
 * Whop injects `window.whop` into every page it serves, before any app code
 * runs, and fires page views and checkout events on its own. Everything the
 * pixel cannot infer — a lead form, a service being looked at, a deposit being
 * started — has to be sent by the page.
 *
 * Outside Whop hosting (Lovable preview, localhost, a plain static host) there
 * is no pixel, so every call here is a no-op. That keeps the site honest: it
 * never pretends to track what it cannot.
 *
 * Docs: https://docs.whop.com/developer/websites/tracking
 */

type WhopTrackProps = {
  value?: number;
  currency?: string;
  /** Dedupe key. Whop counts each (name, event_id) pair once. */
  event_id?: string;
} & Record<string, unknown>;

type WhopPixel = {
  track?: (name: string, props?: WhopTrackProps) => void;
};

declare global {
  interface Window {
    whop?: WhopPixel;
  }
}

/** True when the Whop pixel is present on this page. */
export function hasWhopPixel(): boolean {
  return typeof window !== "undefined" && typeof window.whop?.track === "function";
}

/** Fires a Whop pixel event. Never throws, never blocks the UI. */
export function trackWhop(name: string, props?: WhopTrackProps): void {
  if (typeof window === "undefined") return;

  // Mirror the call locally so `/admin/pixels` has something to show even when
  // Whop's pixel is blocked, still booting, or absent outside Whop hosting.
  mirrorLocally(name, props);

  const pixel = window.whop;
  if (!pixel || typeof pixel.track !== "function") return;

  try {
    // Keep the receiver: the pixel reads its own state off `this`.
    pixel.track(name, props ?? {});
  } catch {
    // Analytics must never break a purchase or a form submit.
  }
}

/**
 * `POST /api/track`, fire-and-forget. A beacon survives the page unloading, so
 * a click that navigates away still reaches the internal event log.
 */
function mirrorLocally(name: string, props?: WhopTrackProps): void {
  try {
    const value =
      typeof props?.value === "number"
        ? `${props.value} ${String(props.currency ?? "usd").toLowerCase()}`
        : "";
    const body = JSON.stringify({
      name,
      page: `${window.location.pathname}${window.location.hash}`,
      value,
    });

    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      return;
    }

    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Same rule as the pixel: telemetry never breaks the page.
  }
}

/**
 * Fires as soon as the pixel exists. Whop injects the pixel after the app boots,
 * so an event fired from a mount effect would otherwise be a silent no-op.
 * Gives up after `timeoutMs` rather than polling forever.
 */
export function trackWhenReady(name: string, props?: WhopTrackProps, timeoutMs = 10_000): void {
  if (typeof window === "undefined") return;
  if (hasWhopPixel()) {
    trackWhop(name, props);
    return;
  }

  const started = Date.now();
  const attempt = () => {
    if (hasWhopPixel()) {
      trackWhop(name, props);
      return;
    }
    if (Date.now() - started > timeoutMs) return;
    window.setTimeout(attempt, 250);
  };

  window.setTimeout(attempt, 250);
}

/**
 * A unique id for one real-world action, so a refresh or a retry cannot be
 * counted twice. Falls back when crypto.randomUUID is unavailable (older
 * WebViews, some in-app browsers).
 */
export function newEventId(prefix = "evt"): string {
  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

  return `${prefix}_${uuid}`;
}

/** The custom events this template fires itself. */
export const WHOP_EVENTS = {
  estimateRequested: "estimate_requested",
  serviceViewed: "service_viewed",
  depositStarted: "deposit_started",
  checkoutCompleted: "checkout_completed",
} as const;
