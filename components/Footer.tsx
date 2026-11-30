import { Suspense } from "react";
import { HiddenAdminEntry } from "@/components/HiddenAdminEntry";
import { Logo } from "@/components/Logo";
import { NavLink } from "@/components/NavLink";
import { communityLinks, nav, site } from "@/content/site";
import { adminPath } from "@/lib/admin/path";
import type { PublicSettings } from "@/lib/cms";

export function Footer({ settings }: { settings: PublicSettings }) {
  return (
    <footer className="border-t border-white/10 bg-ink">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <HiddenAdminEntry href={adminPath("/login")}>
              <Logo className="h-12 w-24" />
            </HiddenAdminEntry>
            <p className="font-display text-xl leading-none">
              Buzz Boxx <span className="text-sun">PXV</span>
            </p>
          </div>
          <p className="mt-4 max-w-sm text-base leading-7 text-muted">
            {site.dba}. Premium traveling haircuts by {site.barber}, dispatched from {site.dispatchShop}.
          </p>
          {settings.phone ? (
            <a href={`tel:${settings.phone}`} className="mt-4 block text-sm text-muted">
              {settings.phone}
            </a>
          ) : (
            <p className="mt-4 text-sm text-muted">{site.phonePlaceholder}</p>
          )}
          {settings.email ? (
            <a href={`mailto:${settings.email}`} className="block text-sm text-muted">
              {settings.email}
            </a>
          ) : (
            <p className="text-sm text-muted">{site.emailPlaceholder}</p>
          )}
          <a
            href={settings.instagramUrl}
            className="mt-3 inline-block text-sm text-sun hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            Instagram {settings.instagramHandle}
          </a>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-gold">Visit</p>
          <ul className="mt-4 space-y-2">
            <Suspense fallback={null}>
              {nav.map((item) => (
                <li key={item.href}>
                  <NavLink href={item.href} variant="footer">
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <li>
                <NavLink href="/book" variant="footer">
                  Book a house call
                </NavLink>
              </li>
              <li>
                <NavLink href="/request" variant="footer">
                  Partner with us
                </NavLink>
              </li>
            </Suspense>
          </ul>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-gold">Community</p>
          <ul className="mt-4 space-y-2">
            <Suspense fallback={null}>
              {communityLinks.map((item) => (
                <li key={item.href}>
                  <NavLink href={item.href} variant="footer">
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </Suspense>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-6 md:flex-row md:items-center md:justify-end">
          <a
            href={settings.inShopUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-white/20 px-4 text-sm font-semibold hover:border-gold"
          >
            {settings.inShopLabel}
          </a>
        </div>
        <div className="mx-auto w-full max-w-6xl px-5 pb-8 text-xs leading-5 text-muted">
          <p>{site.cancellation}</p>
          <p className="mt-2">© 2026 {site.legalName}. Membership prices on this site are examples until confirmed. Event dates are priced with Mike after the inquiry.</p>
        </div>
      </div>
    </footer>
  );
}
