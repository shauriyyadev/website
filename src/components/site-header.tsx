import { Phone } from "lucide-react";
import { BrandLockup } from "@/components/brand";

/**
 * The site header, shared by the marketing page and the checkout so the brand
 * never drops away when a buyer steps into the payment flow.
 *
 * `base` is the prefix for in-page anchors: empty on `/`, `"/"` everywhere else
 * so "Services" still lands on the homepage instead of a dead `#solutions` on a
 * checkout route. The header is sticky, so it stays put while the buyer scrolls
 * the payment form.
 */
const NAV_LINKS = [
  { label: "Services", href: "#solutions" },
  { label: "Pricing", href: "#payment" },
  { label: "Service Area", href: "#coverage" },
  { label: "Reviews", href: "#stories" },
  { label: "FAQ", href: "#faq" },
];

export function SiteHeader({ base = "" }: { base?: string }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-[65px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="/"
          className="flex min-w-0 items-center gap-2.5"
          aria-label="Vanguard Roofing — home"
        >
          <BrandLockup />
        </a>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={`${base}${link.href}`}
              className="nav-link text-[0.8125rem] font-semibold text-foreground/80 transition-colors hover:text-copper"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-4">
          <a
            href="tel:5550100199"
            className="numeral link-quiet hidden items-center gap-2 text-[0.8125rem] font-bold text-foreground/80 transition-colors hover:text-copper sm:inline-flex"
          >
            <Phone aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
            (555) 010-0199
          </a>
          <a
            href={`${base}#planner`}
            className="btn-copper whitespace-nowrap !px-4 !py-2.5 sm:!px-5"
          >
            Free estimate
          </a>
        </div>
      </div>
    </header>
  );
}
