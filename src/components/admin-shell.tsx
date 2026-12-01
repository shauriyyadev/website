import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Check,
  FileText,
  Loader2,
  Lock,
  LogOut,
  Users,
} from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { siteConfig } from "@/config/site.config";

/**
 * Authenticated chrome for the internal CRM.
 *
 * The public site never links here. A single password sets a signed HttpOnly
 * cookie for seven days, so an operator can close the laptop and come back to
 * the same leads and invoices without a user table or a third-party identity
 * provider.
 */

type SessionState = "checking" | "anonymous" | "authenticated";

const NAV = [
  { to: "/admin/leads", label: "Leads", icon: Users },
  { to: "/admin/invoices", label: "Invoices", icon: FileText },
  { to: "/admin/pixels", label: "Events", icon: BarChart3 },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>("checking");
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const checkSession = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/session", { cache: "no-store" });
      const body = (await response.json().catch(() => ({}))) as { authenticated?: boolean };
      setSession(response.ok && body.authenticated ? "authenticated" : "anonymous");
    } catch {
      setSession("anonymous");
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  if (session === "checking") {
    return (
      <div className="grid min-h-screen place-items-center bg-cream px-4">
        <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-copper" /> Checking your session…
        </p>
      </div>
    );
  }

  if (session === "anonymous") {
    return <AdminLogin onSuccess={() => setSession("authenticated")} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" aria-label={`${siteConfig.company.name} home`} className="mr-auto min-w-0">
            <BrandLockup />
          </Link>

          <nav
            aria-label="Admin sections"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:w-auto"
          >
            {NAV.map((item) => {
              const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.75rem] font-bold transition-colors ${
                    active
                      ? "bg-ink text-paper"
                      : "text-foreground/70 hover:bg-cream hover:text-copper"
                  }`}
                >
                  <item.icon className="h-3.5 w-3.5" strokeWidth={2.25} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-[0.6875rem] font-bold text-foreground/75 transition-colors hover:border-copper/50 hover:text-copper sm:inline-flex"
            >
              View site
            </a>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
                setSession("anonymous");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-[0.6875rem] font-bold text-foreground/75 transition-colors hover:border-copper/50 hover:text-copper"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="border-b border-border/60 bg-cream/60">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-copper sm:px-6">
          <Lock aria-hidden="true" className="h-3 w-3" /> Private CRM · {siteConfig.company.name}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>

      <footer className="mt-10 border-t border-border/70 bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-[0.6875rem] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Data lives in <code className="text-foreground">data/db.json</code>. Override the password
            with <code className="text-foreground">ADMIN_PASSWORD</code>.
          </p>
          <a href="/" className="link-quiet font-bold text-copper">
            Back to the public site →
          </a>
        </div>
      </footer>
    </div>
  );
}

function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not sign in.");
      onSuccess();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-cream px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-[0_30px_80px_-52px_oklch(0.21_0.058_27/60%)] sm:p-8">
          <BrandLockup />

          <p className="mt-7 flex items-center gap-2 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-copper">
            <Lock aria-hidden="true" className="h-3.5 w-3.5" /> Private workspace
          </p>
          <h1 className="display-md mt-3">Sign in to the office.</h1>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Leads, invoices and conversion events for {siteConfig.company.name}.
          </p>

          <form onSubmit={onSubmit} className="mt-6 grid gap-3.5">
            <label className="grid gap-1.5 text-[0.75rem] font-bold">
              Admin password
              <input
                required
                autoFocus
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field"
                placeholder="••••••••"
              />
            </label>

            <p className="flex items-start gap-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-copper" strokeWidth={2.5} />
              This browser stays signed in for seven days.
            </p>

            {error ? (
              <p
                role="alert"
                className="rounded-lg bg-destructive/8 px-3.5 py-2.5 text-[0.75rem] font-semibold leading-relaxed text-destructive ring-1 ring-inset ring-destructive/20"
              >
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="btn-copper w-full !py-3.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking…
                </>
              ) : (
                "Open dashboard"
              )}
            </button>
          </form>

          <p className="mt-4 text-center text-[0.625rem] leading-relaxed text-muted-foreground">
            Set <code className="text-foreground">ADMIN_PASSWORD</code> in{" "}
            <code className="text-foreground">.env</code> before going live.
          </p>
        </div>

        <p className="mt-4 text-center">
          <a href="/" className="link-quiet text-[0.75rem] font-bold text-copper">
            ← Back to the website
          </a>
        </p>
      </div>
    </div>
  );
}

/** Page heading inside the already-authenticated shell. */
export function AdminPage({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="display-lg text-[1.875rem] sm:text-[2.125rem]">{title}</h1>
          <div className="mt-2 max-w-2xl text-[0.8125rem] leading-[1.7] text-muted-foreground">
            {subtitle}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="mt-7">{children}</div>
    </>
  );
}

export function AdminButton({
  children,
  onClick,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-[0.75rem] font-bold text-foreground transition-colors hover:border-copper/60 hover:text-copper disabled:opacity-60"
    >
      {children}
    </button>
  );
}

export function AdminError({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-[0.8125rem] leading-relaxed text-destructive"
    >
      {children}
    </p>
  );
}

export function EventPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[0.6875rem] font-semibold text-secondary-foreground">
      {children}
    </span>
  );
}
