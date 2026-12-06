import { ArrowRight, BadgeCheck, Clock, CreditCard, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { fullAddress, siteConfig } from "@/config/site.config";
import { trackCall } from "@/lib/track";

/** Shared dark footer for the storefront pages. */
export function SiteFooter() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-14 sm:px-6 lg:pb-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.35fr_0.85fr_0.85fr_0.95fr]">
          <div>
            <BrandLockup tone="paper" />
            <p className="mt-4 max-w-xs text-[0.8125rem] leading-[1.7] text-paper/70">
              {siteConfig.company.tagline} Licensed, insured and locally accountable across Dallas
              and Collin County.
            </p>
            <ul className="mt-5 space-y-2.5 text-[0.8125rem] text-paper/80">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-ember" />
                <a
                  href={`tel:${siteConfig.company.phoneHref}`}
                  onClick={() => trackCall("footer")}
                  className="numeral link-quiet font-semibold hover:text-ember"
                >
                  {siteConfig.company.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-ember" />
                <a href={`mailto:${siteConfig.company.email}`} className="link-quiet hover:text-ember">
                  {siteConfig.company.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
                {fullAddress}
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-ember" />
                {siteConfig.company.hours}
              </li>
            </ul>
            <a href="/instant-quote" className="btn-copper mt-6 !py-3 text-[0.75rem]">
              Instant roof quote <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <nav aria-label="Services">
            <h3 className="text-[0.625rem] font-bold uppercase tracking-[0.16em] text-paper/55">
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
              <li>
                <a href="/#gallery" className="link-quiet hover:text-ember">
                  Project gallery
                </a>
              </li>
            </ul>
          </nav>

          <nav aria-label="Service areas">
            <h3 className="text-[0.625rem] font-bold uppercase tracking-[0.16em] text-paper/55">
              Where we work
            </h3>
            <ul className="mt-4 space-y-2.5 text-[0.8125rem] text-paper/80">
              {siteConfig.serviceAreas.map((area) => (
                <li key={area.slug}>
                  <a href={`/areas/${area.slug}`} className="link-quiet hover:text-ember">
                    {area.city}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href="/#areas"
              className="mt-4 inline-flex items-center gap-1.5 text-[0.6875rem] font-bold text-ember hover:underline"
            >
              All service areas <ArrowRight className="h-3 w-3" />
            </a>
          </nav>

          <div>
            <h3 className="text-[0.625rem] font-bold uppercase tracking-[0.16em] text-paper/55">
              Credentials
            </h3>
            <ul className="mt-4 space-y-2.5 text-[0.75rem] text-paper/80">
              {siteConfig.certifications.map((cert) => (
                <li key={cert.name} className="flex items-start gap-2">
                  <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ember" />
                  <span>
                    <span className="font-semibold text-paper">{cert.name}</span>
                    <span className="block text-[0.6875rem] text-paper/55">{cert.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3 text-[0.6875rem] text-paper/60">
              <a href="/#payments" className="inline-flex items-center gap-1.5 hover:text-ember">
                <CreditCard className="h-3.5 w-3.5" /> Ways to pay
              </a>
              <a href="/#financing" className="inline-flex items-center gap-1.5 hover:text-ember">
                <ShieldCheck className="h-3.5 w-3.5" /> Financing
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-paper/15 pt-5 text-[0.6875rem] text-paper/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.company.name} · License{" "}
            {siteConfig.company.license} · {siteConfig.company.insurance}
          </p>
          <p>{siteConfig.company.warranty}</p>
        </div>
        <p className="mt-2 text-[0.625rem] leading-relaxed text-paper/40">
          Financing is subject to lender approval. Checking options does not affect your credit
          score. We never ask for card details by text or email.
        </p>
      </div>
    </footer>
  );
}
