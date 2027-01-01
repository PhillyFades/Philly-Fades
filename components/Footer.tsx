import Link from "next/link";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { HiddenAdminEntry } from "@/components/HiddenAdminEntry";
import { Logo } from "@/components/Logo";
import { NavLink, StaticLink } from "@/components/NavLink";
import { NewTabNote } from "@/components/ui";
import { communityLinks, serviceLinks, site } from "@/content/site";
import { footerDisclaimer } from "@/content/compliance";
import { telHref } from "@/lib/admin/clients";
import { adminPath } from "@/lib/admin/path";
import { newYorkToday } from "@/lib/admin/dates";
import type { PublicSettings } from "@/lib/cms";

const partnershipLinks = [{ href: "/programs", label: "All partnerships" }, ...communityLinks, { href: "/request", label: "Partnership inquiry" }];

function LinkColumn({ title, items }: { title: string; items: ReadonlyArray<{ href: string; label: string }> }) {
  const list = (Item: typeof NavLink) =>
    items.map((item) => (
      <li key={item.href}>
        <Item href={item.href} variant="footer">
          {item.label}
        </Item>
      </li>
    ));
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <ul className="mt-4 space-y-2.5">
        <Suspense fallback={list(StaticLink)}>{list(NavLink)}</Suspense>
      </ul>
    </div>
  );
}

export function Footer({ settings }: { settings: PublicSettings }) {
  return (
    <footer className="glass border-t border-white/10">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:py-16">
        <div className="col-span-2 md:col-span-1">
          <HiddenAdminEntry href={adminPath("/login")}>
            <Logo className="h-20 w-32" />
          </HiddenAdminEntry>
          <p className="mt-5 max-w-sm text-[0.95rem] leading-7 text-soft">
            Licensed home barber visits by {site.barber} for people who cannot get to a shop, across {site.serviceArea}.
          </p>
          <div className="mt-5 space-y-1 text-[0.95rem]">
            {settings.phone ? (
              <a href={telHref(settings.phone) ?? `tel:${settings.phone.replace(/[^\d+]/g, "")}`} className="block py-1.5 text-white hover:text-sun">
                {settings.phone}
              </a>
            ) : null}
            {settings.email ? (
              <a href={`mailto:${settings.email}`} className="block break-all py-1.5 text-white hover:text-sun">
                {settings.email}
              </a>
            ) : null}
            <a href={settings.instagramUrl} className="block text-sun hover:underline" target="_blank" rel="noreferrer">
              Instagram {settings.instagramHandle}
              <NewTabNote />
            </a>
          </div>
          <p className="mt-5 text-sm leading-6 text-muted">
            Dispatched from {site.dispatchShop}
            <br />
            <a href={site.dispatchMapUrl} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-4 hover:text-sun">
              {site.dispatchAddress}
              <NewTabNote />
            </a>
          </p>
        </div>
        <LinkColumn title="Home visits" items={serviceLinks} />
        <LinkColumn title="Partnerships" items={partnershipLinks} />
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl space-y-3 px-5 py-8 text-sm leading-6 text-muted">
          <p>{footerDisclaimer()}</p>
          <p>
            Can travel to a shop?{" "}
            <a href={settings.inShopUrl} target="_blank" rel="noreferrer" className="text-sun hover:underline">
              {settings.inShopLabel}
              <NewTabNote />
            </a>
          </p>
          <p>
            © <CopyrightYear /> {site.legalName}. Home visits start at {site.houseCallFrom}.{" "}
            <Link href="/privacy" className="text-sun hover:underline">
              Privacy
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

// Cached so the clock read is allowed in the prerendered shell; "hours" rolls it over soon after New Year in Philadelphia.
async function CopyrightYear() {
  "use cache";
  cacheLife("hours");
  return newYorkToday().slice(0, 4);
}
