import { siteConfig } from "@/config/site.config";

/**
 * Apex Shield mark: a shield silhouette with a roof apex cut out of it.
 *
 * Drawn inline so the brand does not depend on a raster file, and so the mark
 * inherits the current colour on dark or light surfaces. Drop a logo image into
 * `src/assets` later if the company has one.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-[0.35rem] bg-ink shadow-[inset_0_0_0_1px_oklch(1_0_0/12%)] sm:h-10 sm:w-10 ${className}`}
    >
      <svg viewBox="0 0 40 40" className="h-6 w-6 sm:h-[1.7rem] sm:w-[1.7rem]" role="presentation">
        <path
          d="M20 3.5 34.5 8.6v11.1c0 8.9-5.7 14.3-14.5 17.8C11.2 34 5.5 28.6 5.5 19.7V8.6Z"
          fill="var(--copper)"
        />
        <path d="M20 11.5 27.4 27h-4.9L20 21.1 17.5 27h-4.9Z" fill="var(--ink)" />
        <path d="M13 30h14" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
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
        <span className="block truncate font-display text-[1.0625rem] font-extrabold leading-none tracking-[-0.028em] sm:text-[1.1875rem]">
          {siteConfig.company.name}
        </span>
        <span
          className={`mt-1 hidden text-[0.5625rem] font-bold uppercase tracking-[0.15em] sm:block ${
            tone === "paper" ? "text-paper/55" : "text-muted-foreground"
          }`}
        >
          Roofing · {siteConfig.company.city}, {siteConfig.company.state}
        </span>
      </span>
    </span>
  );
}
