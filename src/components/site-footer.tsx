import { CreditCard, Mail, MapPin, Phone } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { fullAddress, siteConfig } from "@/config/site.config";
import { trackCall } from "@/lib/track";

/** Shared dark footer for the storefront pages. */
export function SiteFooter() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-4 py-14 pb-24 sm:px-6 lg:pb-14">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <BrandLockup tone="paper" />
            <p className="mt-4 max-w-xs text-[0.8125rem] leading-[1.7] text-paper/70">
              {siteConfig.company.tagline}
            </p>
            <ul className="mt-5 space-y-2.5 text-[0.8125rem] text-paper/80">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-ember/80" />
                <a
                  href={`tel:${siteConfig.company.phoneHref}`}
                  onClick={() => trackCall("footer")}
                  className="numeral link-quiet hover:text-ember"
                >
                  {siteConfig.company.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-ember/80" />
                <a
                  href={`mailto:${siteConfig.company.email}`}
                  className="link-quiet hover:text-ember"
                >
                  {siteConfig.company.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 text-ember/80" />
                {fullAddress}
              </li>
              <li className="flex items-center gap-2.5">
                <CreditCard className="h-4 w-4 text-ember/80" />
                <a href="/#payments" className="link-quiet hover:text-ember">
                  Ways to pay
                </a>
              </li>
            </ul>
          </div>

          <nav aria-label="Services">
            <h3 className="text-[0.625rem] font-bold uppercase tracking-[0.16em] text-paper/60">
              Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-[0.8125rem] text-paper/80">
              {siteConfig.services.map((service) => (
                <li key={service.slug}>
                  <a href={`/services/${service.slug}`} className="link-quiet hover:text-ember">
                    {service.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Service areas">
            <h3 className="text-[0.625rem] font-bold uppercase tracking-[0.16em] text-paper/60">
              Where we work
            </h3>
            <ul className="mt-4 space-y-2.5 text-[0.8125rem] text-paper/80">
              {siteConfig.serviceAreas.slice(0, 6).map((area) => (
                <li key={area.slug}>
                  <a href={`/areas/${area.slug}`} className="link-quiet hover:text-ember">
                    {area.city}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-paper/20 pt-5 text-[0.6875rem] text-paper/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.company.name} · License{" "}
            {siteConfig.company.license} · {siteConfig.company.insurance}
          </p>
          <p>{siteConfig.company.warranty}</p>
        </div>
      </div>
    </footer>
  );
}
