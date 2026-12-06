import { ArrowRight, BadgeCheck, Clock, MapPin, Phone, Star } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { siteConfig } from "@/config/site.config";
import { trackCall } from "@/lib/track";

const NAV_LINKS = [
  { label: "Roofing Services", href: "/#services" },
  { label: "Instant Estimate", href: "/instant-quote" },
  { label: "Storm & Hail", href: "/services/storm-hail-damage" },
  { label: "Service Areas", href: "/#areas" },
  { label: "Reviews", href: "/#reviews" },
];

export function SiteHeader() {
  return (
    <>
      {/* Utility bar: the facts a homeowner checks before they trust a roofer. */}
      <div className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 text-[0.6875rem] font-medium text-paper/75 sm:px-6">
          <p className="flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="h-3 w-3 text-ember" />
            Serving {siteConfig.company.city} + {siteConfig.serviceAreas.map((a) => a.city).join(", ")}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="hidden items-center gap-1.5 sm:flex">
              <Star aria-hidden="true" className="h-3 w-3 fill-ember text-ember" />
              {siteConfig.company.rating} ★ · {siteConfig.company.reviewCount}+ reviews
            </span>
            <span className="hidden items-center gap-1.5 md:flex">
              <BadgeCheck aria-hidden="true" className="h-3 w-3 text-ember" />
              {siteConfig.company.license}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock aria-hidden="true" className="h-3 w-3 text-ember" />
              {siteConfig.company.emergency}
            </span>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="/" className="min-w-0" aria-label={`${siteConfig.company.name} — home`}>
            <BrandLockup />
          </a>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="nav-link text-[0.8125rem] font-semibold text-foreground/80 transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={`tel:${siteConfig.company.phoneHref}`}
              onClick={() => trackCall("header")}
              className="numeral link-quiet hidden items-center gap-2 text-[0.8125rem] font-bold text-foreground/80 transition-colors hover:text-foreground sm:inline-flex"
            >
              <Phone aria-hidden="true" className="h-3.5 w-3.5 text-copper" strokeWidth={2.4} />
              {siteConfig.company.phoneDisplay}
            </a>
            <a href="/instant-quote" className="btn-copper whitespace-nowrap !px-3.5 !py-2.5 sm:!px-5">
              <span className="sm:hidden">Instant Quote</span>
              <span className="hidden sm:inline">Instant Roof Quote</span>
              <ArrowRight className="hidden h-3.5 w-3.5 sm:block" />
            </a>
          </div>
        </div>
      </header>
    </>
  );
}

/** Fixed bottom conversion bar for phones; hidden from tablet up. */
export function MobileCtaBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 border-t border-paper/15 bg-ink p-2 shadow-[0_-12px_30px_oklch(0.1_0_0/25%)] lg:hidden">
      <a
        href={`tel:${siteConfig.company.phoneHref}`}
        onClick={() => trackCall("mobile_bar")}
        className="flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-[0.35rem] px-1.5 py-3 text-center text-[0.6875rem] font-extrabold leading-tight text-paper min-[380px]:text-[0.75rem] min-[380px]:gap-2"
      >
        <Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-ember" />
        Call Now: {siteConfig.company.phoneDisplay}
      </a>
      <a
        href="/instant-quote"
        className="flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-[0.35rem] bg-copper px-1.5 py-3 text-center text-[0.6875rem] font-extrabold leading-tight text-primary-foreground min-[380px]:text-[0.75rem]"
      >
        Instant Roof Quote
        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      </a>
    </div>
  );
}
