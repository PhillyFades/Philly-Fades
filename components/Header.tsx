"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ComponentProps } from "react";
import { Logo } from "@/components/Logo";
import { NavLink, StaticLink } from "@/components/NavLink";
import { Button } from "@/components/ui";
import { communityLinks, nav, site } from "@/content/site";

type Variant = ComponentProps<typeof NavLink>["variant"];

// Active-state links read the URL, so they need Suspense; the fallback renders the same links without it.
function Links({ items, variant }: { items: ReadonlyArray<{ href: string; label: string }>; variant: Variant }) {
  const fallback = items.map((item) => (
    <StaticLink key={item.href} href={item.href} variant={variant}>
      {item.label}
    </StaticLink>
  ));
  return (
    <Suspense fallback={fallback}>
      {items.map((item) => (
        <NavLink key={item.href} href={item.href} variant={variant}>
          {item.label}
        </NavLink>
      ))}
    </Suspense>
  );
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  // The header stays mounted between pages, so close the phone menu after a link is followed.
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [pathname]);

  // Escape or a click outside closes the phone menu, like any other popup.
  useEffect(() => {
    const close = (event: Event) => {
      const details = menu.current;
      if (!details?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        details.open = false;
        details.querySelector("summary")?.focus();
      } else if (!details.contains(event.target as Node)) {
        details.open = false;
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        className={`mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 rounded-full border px-3 pl-4 transition-colors duration-300 sm:pl-5 ${
          scrolled ? "glass border-white/12 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.9)]" : "border-transparent bg-transparent"
        }`}
      >
        <Link href="/" className="flex shrink-0 items-center" aria-label={`${site.name} home`}>
          <Logo priority className="h-12 w-[5rem] sm:h-14 sm:w-[5.75rem]" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          <Links items={nav} variant="header" />
        </nav>

        <div className="flex items-center gap-2">
          {/* Many clients and caregivers would rather call; keep the number one tap away on every page. */}
          <a
            href={site.phoneHref}
            aria-label={`Call ${site.phone}`}
            className="hidden h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-white/20 px-3 text-sm font-semibold text-white transition-colors hover:border-sun hover:text-sun min-[370px]:inline-flex xl:px-4"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-[1.1rem] w-[1.1rem] fill-current">
              <path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
            </svg>
            <span className="hidden xl:inline">{site.phone}</span>
          </a>
          <Button href="/book" className="!min-h-11 whitespace-nowrap !px-5 text-sm">
            Book a visit
          </Button>
          <details ref={menu} className="relative lg:hidden">
            <summary className="inline-flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-white/20 [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Menu</span>
              <span aria-hidden className="flex flex-col gap-1.5">
                <span className="block h-0.5 w-5 bg-white" />
                <span className="block h-0.5 w-5 bg-white" />
              </span>
            </summary>
            <nav
              className="glass absolute right-0 top-14 z-50 max-h-[calc(100dvh-6rem)] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-white/10 p-5 shadow-2xl"
              aria-label="Mobile"
            >
              <div className="flex flex-col">
                <Links items={nav} variant="mobile" />
              </div>
              <p className="eyebrow mt-5 border-t border-white/10 pt-5">Partnerships</p>
              <div className="mt-1 flex flex-col">
                <Links items={communityLinks} variant="mobile-sub" />
                <Links items={[{ href: "/request", label: "Partnership inquiry" }]} variant="mobile-sub" />
              </div>
              <div className="mt-5 grid gap-2 border-t border-white/10 pt-5">
                <Button href="/book">Book a visit</Button>
                <Button href={site.phoneHref} variant="ghost">
                  Call {site.phone}
                </Button>
              </div>
              {/* Returning clients otherwise have to scroll to the footer on a phone to find their account. */}
              <div className="mt-3 flex flex-col">
                <Links items={[{ href: "/account", label: "Client account" }]} variant="mobile-sub" />
              </div>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
