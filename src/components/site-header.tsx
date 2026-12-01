import { Phone, ArrowRight } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { siteConfig } from "@/config/site.config";
import { trackCall } from "@/lib/track";

const NAV_LINKS = [
  { label: "Services", href: "/#services" },
  { label: "Cost Calculator", href: "/#calculator" },
  { label: "Storm Claims", href: "/services/storm-damage-emergency-leak" },
  { label: "Service Areas", href: "/#areas" },
  { label: "Reviews", href: "/#reviews" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/92 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="/" className="min-w-0" aria-label={`${siteConfig.company.name} — home`}>
          <BrandLockup />
        </a>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="nav-link text-[0.8125rem] font-semibold text-foreground/80 transition-colors hover:text-copper"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={`tel:${siteConfig.company.phoneHref}`}
            onClick={() => trackCall("header")}
            className="numeral link-quiet hidden items-center gap-2 text-[0.8125rem] font-bold text-foreground/80 transition-colors hover:text-copper sm:inline-flex"
          >
            <Phone aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
            {siteConfig.company.phoneDisplay}
          </a>
          <a href="/#estimate" className="btn-copper whitespace-nowrap !px-4 !py-2.5 sm:!px-5">
            Book Free Inspection
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}

/** Fixed bottom conversion bar for phones; hidden from tablet up. */
export function MobileCtaBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 border-t border-paper/15 bg-ink p-2 shadow-[0_-12px_30px_oklch(0.1_0_0/25%)] lg:hidden">
      <a
        href={`tel:${siteConfig.company.phoneHref}`}
        onClick={() => trackCall("mobile_bar")}
        className="flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-[0.75rem] font-extrabold text-paper"
      >
        <Phone aria-hidden="true" className="h-4 w-4 text-ember" />
        Call 24/7 Emergency
      </a>
      <a
        href="/#estimate"
        className="flex items-center justify-center gap-2 rounded-lg bg-copper px-3 py-3 text-[0.75rem] font-extrabold text-primary-foreground"
      >
        Get Instant Estimate
        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
