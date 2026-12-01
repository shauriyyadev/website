import { House } from "lucide-react";
import { siteConfig } from "@/config/site.config";

/**
 * Text-first brand lockup, driven entirely by `site.config.ts`.
 *
 * The initials tile makes a new contractor's brand feel intentional without
 * requiring a logo file; drop an image into `src/assets` later if preferred.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-copper text-[0.6875rem] font-extrabold tracking-[0.04em] text-primary-foreground shadow-[inset_0_0_0_1px_oklch(1_0_0/20%)] sm:h-10 sm:w-10 ${className}`}
    >
      {siteConfig.company.logoInitials || <House className="h-4 w-4" />}
    </span>
  );
}

export function BrandLockup({
  tone = "ink",
  className = "",
}: {
  tone?: "ink" | "paper";
  className?: string;
}) {
  return (
    <span className={`flex min-w-0 items-center gap-2.5 ${className}`} data-tone={tone}>
      <BrandMark />
      <span className="min-w-0">
        <span className="block truncate font-display text-[1.0625rem] font-semibold leading-none tracking-[-0.012em] sm:text-[1.25rem]">
          {siteConfig.company.name}
        </span>
        <span
          className={`mt-1 hidden text-[0.5625rem] font-bold uppercase tracking-[0.13em] sm:block ${
            tone === "paper" ? "text-paper/55" : "text-muted-foreground"
          }`}
        >
          Roofing · {siteConfig.company.city}, {siteConfig.company.state}
        </span>
      </span>
    </span>
  );
}
