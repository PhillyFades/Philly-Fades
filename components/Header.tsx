"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { NavLink, StaticLink } from "@/components/NavLink";
import { communityLinks, nav, site } from "@/content/site";

function PrimaryLinks({ active }: { active: boolean }) {
  if (!active) {
    return (
      <>
        {nav.map((item) => (
          <StaticLink key={item.href} href={item.href} variant="header">
            {item.label}
          </StaticLink>
        ))}
      </>
    );
  }
  return (
    <>
      {nav.map((item) => (
        <NavLink key={item.href} href={item.href} variant="header">
          {item.label}
        </NavLink>
      ))}
    </>
  );
}

function MobileLinks({ active }: { active: boolean }) {
  if (!active) {
    return (
      <>
        {nav.map((item) => (
          <StaticLink key={item.href} href={item.href} variant="mobile">
            {item.label}
          </StaticLink>
        ))}
        <p className="pt-2 text-sm uppercase tracking-[0.16em] text-gold">Partnerships</p>
        {communityLinks.map((item) => (
          <StaticLink key={item.href} href={item.href} variant="mobile-sub">
            {item.label}
          </StaticLink>
        ))}
        <StaticLink href="/request" variant="mobile">
          Partnership inquiry
        </StaticLink>
      </>
    );
  }
  return (
    <>
      {nav.map((item) => (
        <NavLink key={item.href} href={item.href} variant="mobile">
          {item.label}
        </NavLink>
      ))}
      <p className="pt-2 text-sm uppercase tracking-[0.16em] text-gold">Partnerships</p>
      {communityLinks.map((item) => (
        <NavLink key={item.href} href={item.href} variant="mobile-sub">
          {item.label}
        </NavLink>
      ))}
      <NavLink href="/request" variant="mobile">
        Partnership inquiry
      </NavLink>
    </>
  );
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A <details> menu stays open across client-side navigation, so close it on a link tap, a tap outside, or Escape.
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: Event) => {
      const details = menu.current;
      if (!details?.open) return;
      const target = event.target as Element;
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        details.open = false;
        details.querySelector("summary")?.focus();
      } else if (!details.contains(target) || target.closest("#mobile-nav a")) {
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

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        className={`mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 rounded-full border px-3 pl-4 transition-colors duration-300 sm:pl-5 ${
          scrolled ? "glass border-white/12 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.9)]" : "border-transparent bg-transparent"
        }`}
      >
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3" aria-label={`${site.name} home`}>
          <Logo priority className="h-12 w-[5rem] shrink-0 sm:h-14 sm:w-[5.75rem]" />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          <Suspense fallback={<PrimaryLinks active={false} />}>
            <PrimaryLinks active />
          </Suspense>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/book"
            className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-sun px-4 text-sm font-semibold text-ink hover:bg-[#ffd633] sm:px-5"
          >
            Check eligibility
          </Link>
          <details ref={menu} className="relative lg:hidden">
            <summary className="inline-flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-white/20 [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Open menu</span>
              <span aria-hidden className="flex flex-col gap-1.5">
                <span className="block h-0.5 w-5 bg-white" />
                <span className="block h-0.5 w-5 bg-white" />
                <span className="block h-0.5 w-5 bg-sun" />
              </span>
            </summary>
            <nav
              id="mobile-nav"
              className="glass absolute right-0 top-14 z-50 w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl border border-white/10 px-5 py-6 shadow-2xl"
              aria-label="Mobile"
            >
              <div className="flex flex-col gap-4">
                <Suspense fallback={<MobileLinks active={false} />}>
                  <MobileLinks active />
                </Suspense>
                <Link
                  href="/book"
                  className="mt-2 inline-flex min-h-12 items-center justify-center rounded-full bg-sun px-5 font-semibold text-ink"
                >
                  Check eligibility
                </Link>
              </div>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
