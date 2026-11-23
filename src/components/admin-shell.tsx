import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { BrandLockup } from "@/components/brand";

/**
 * Chrome for each internal page.
 *
 * Same header and brand as the storefront, with a visible "internal" strip so
 * nobody mistakes these pages for something a customer should see. Each page is
 * standalone: there is deliberately no admin navigation or cross-link here, and
 * nothing in the public header, footer or sitemap links to any `/admin` route.
 */
export function AdminShell({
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
    <div className="min-h-screen bg-background">
      <SiteHeader base="/" />

      <div className="border-b border-border/70 bg-cream/60">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-[0.625rem] font-bold uppercase tracking-[0.14em] text-copper">
            <Lock aria-hidden="true" className="h-3 w-3" /> Internal · unlisted
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="display-lg text-[1.875rem] sm:text-[2.125rem]">{title}</h1>
            <p className="mt-2 max-w-xl text-[0.8125rem] leading-[1.7] text-muted-foreground">
              {subtitle}
            </p>
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>

        <div className="mt-7">{children}</div>
      </main>

      <footer className="mt-8 bg-ink text-paper">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-7 text-[0.6875rem] text-paper/72 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <BrandLockup tone="paper" />
          <p>Internal tools · not linked from the public site · © 2026 Vanguard Roofing LLC</p>
          <Link to="/" className="link-quiet font-bold text-paper/85 hover:text-ember">
            View the site →
          </Link>
        </div>
      </footer>
    </div>
  );
}

/** A neutral button that matches the CTA's shape without competing with it. */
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

/** Pill used by the leads service badge and the event table. */
export function EventPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[0.6875rem] font-semibold text-secondary-foreground">
      {children}
    </span>
  );
}
