/**
 * One place that talks to the Whop API from the server.
 *
 * Two transports, and the code that calls this never has to care which:
 *
 *   1. **Hosted on Whop.** The runtime injects `WHOP_API_ORIGIN` and signs
 *      server-side fetches to that origin with the app's own API key. The key is
 *      never exposed to this code, so there is nothing to leak and no secret to
 *      set — leads and setup intents work on a fresh deploy.
 *      https://docs.whop.com/developer/websites/hosting
 *
 *   2. **Everywhere else.** `WHOP_API_KEY` is read from the environment and sent
 *      as a bearer token against the sandbox or production API. That is what
 *      local development and any non-Whop host use.
 *
 * Whop keeps sandbox and production completely separate: different hosts,
 * accounts, keys, and keys that look identical. The environment therefore comes
 * from configuration, never an assumption, so a sandbox key is never sent to the
 * live API.
 */
import { getServerEnv } from "@/server/env";

export type WhopEnvironmentName = "sandbox" | "production";

const PRODUCTION_ORIGIN = "https://api.whop.com";
const SANDBOX_ORIGIN = "https://sandbox-api.whop.com";

export async function getWhopEnvironment(): Promise<WhopEnvironmentName> {
  const value =
    (await getServerEnv("WHOP_ENVIRONMENT")) ??
    (await getServerEnv("VITE_WHOP_ENVIRONMENT")) ??
    "production";

  return value.trim().toLowerCase() === "sandbox" ? "sandbox" : "production";
}

/**
 * The account (`biz_...`) that owns the plans, leads and invoices.
 *
 * Whop hosting injects `WHOP_ACCOUNT_ID` for the app's own business, so this is
 * filled in on a deployed site. Elsewhere, set it alongside the API key.
 */
export async function getWhopAccountId(): Promise<string | undefined> {
  return (await getServerEnv("WHOP_ACCOUNT_ID")) ?? (await getServerEnv("VITE_WHOP_ACCOUNT_ID"));
}

export class WhopNotConfiguredError extends Error {
  readonly missing: string[];

  constructor(missing: string[]) {
    super(
      `Whop is not configured on the server. Set ${missing.join(", ")} in the environment, then restart.`,
    );
    this.name = "WhopNotConfiguredError";
    this.missing = missing;
  }
}

type WhopRequestInit = {
  method?: "GET" | "POST";
  /** JSON body. Serialized here so callers pass an object. */
  body?: unknown;
  /** Leave the hosted proxy's injected credential off (rarely needed). */
  anonymous?: boolean;
  /**
   * Pin the API version for this call. Whop defaults to a two-year-old version
   * when a request carries no `Api-Version-Date` and the key has no pin, and
   * request bodies differ between versions — `line_items` is rejected outright
   * by 2025-01-01. Pin anything whose body has moved.
   */
  apiVersion?: string;
  /**
   * API namespace. Almost every call uses `/api/v1`; the older v5 company
   * endpoints named in some integration briefs live under `/api/v5`.
   */
  apiPrefix?: string;
};

/** API version pinned on calls whose request body has broken across versions. */
export const WHOP_API_VERSION = "2026-11-14-1";

/**
 * Calls the Whop REST API and returns the parsed JSON.
 *
 * Throws `WhopNotConfiguredError` when neither transport is available, and an
 * `Error` carrying Whop's own message when the API rejects the request.
 */
export async function whopApi<T>(path: string, init: WhopRequestInit = {}): Promise<T> {
  const hostedOrigin = await getServerEnv("WHOP_API_ORIGIN");
  const apiKey = await getServerEnv("WHOP_API_KEY");

  if (!hostedOrigin && !apiKey) {
    throw new WhopNotConfiguredError(["WHOP_API_KEY"]);
  }

  const origin = hostedOrigin
    ? hostedOrigin.replace(/\/+$/, "")
    : (await getWhopEnvironment()) === "sandbox"
      ? SANDBOX_ORIGIN
      : PRODUCTION_ORIGIN;

  const headers: Record<string, string> = { "Content-Type": "application/json" };

  // On Whop hosting the proxy attaches the app's key to a request with no
  // Authorization header. Outside it, send the key we were configured with.
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
  if (init.anonymous && hostedOrigin) headers["x-whop-inject-key"] = "none";
  if (init.apiVersion) headers["Api-Version-Date"] = init.apiVersion;

  const response = await fetch(`${origin}${init.apiPrefix ?? "/api/v1"}${path}`, {
    method: init.method ?? "GET",
    headers,
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });

  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : undefined;
  } catch {
    payload = undefined;
  }

  if (!response.ok) {
    // Whop returns a few different error envelopes; pull the first readable
    // message and keep the raw body on the end so a log line is actionable.
    let message = `${response.status} ${response.statusText}`;
    const record = (payload ?? {}) as Record<string, unknown>;

    for (const key of ["message", "error", "detail", "error_description"] as const) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        message = value;
        break;
      }
      if (value && typeof value === "object") {
        const inner = value as Record<string, unknown>;
        const nested = inner["message"] ?? inner["detail"] ?? inner["description"];
        if (typeof nested === "string" && nested.trim()) {
          message = nested;
          break;
        }
      }
    }

    throw new WhopApiError(path, response.status, message, text);
  }

  return payload as T;
}

/**
 * A rejected Whop call. `message` is Whop's own wording — short and buyer-safe
 * for declines, developer-facing for validation — and `body` keeps the raw
 * response so a log line is actionable without guessing.
 */
export class WhopApiError extends Error {
  readonly path: string;
  readonly status: number;
  readonly body: string;

  constructor(path: string, status: number, message: string, body: string) {
    super(message);
    this.name = "WhopApiError";
    this.path = path;
    this.status = status;
    this.body = body;
  }

  /** The full developer string for logs: path, status, message and raw body. */
  get detail(): string {
    return `Whop API ${this.path} failed (${this.status}): ${this.message}${this.body ? ` :: ${this.body.slice(0, 400)}` : ""}`;
  }
}
