"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

const programRequestTypes = new Set(["senior", "sensory", "veterans", "unhoused", "youth"]);
const eventRequestTypes = new Set(["community-event", "corporate"]);

function requestSection(type: string | null) {
  if (!type) return null;
  if (programRequestTypes.has(type)) return "/programs";
  if (eventRequestTypes.has(type)) return "/events";
  return null;
}

export function isNavActive(href: string, pathname: string, requestType: string | null) {
  if (pathname === "/request" || pathname.startsWith("/request/")) {
    return href === requestSection(requestType);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const underline = "underline decoration-[#F8C800] decoration-2 underline-offset-4";

const styles = {
  header: {
    idle: "text-sm text-white/90 hover:text-[#F8C800]",
    active: `text-sm text-[#F8C800] ${underline}`,
  },
  mobile: {
    idle: "flex min-h-12 items-center text-lg text-white",
    active: `flex min-h-12 items-center text-lg text-[#F8C800] ${underline}`,
  },
  "mobile-sub": {
    idle: "flex min-h-11 items-center text-base text-soft",
    active: `flex min-h-11 items-center text-base text-[#F8C800] ${underline}`,
  },
  footer: {
    idle: "text-[0.95rem] text-soft hover:text-white",
    active: `text-[0.95rem] text-white ${underline}`,
  },
} as const;

export function StaticLink({
  href,
  children,
  variant = "header",
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof styles;
}) {
  return (
    <Link href={href} className={styles[variant].idle}>
      {children}
    </Link>
  );
}

export function NavLink({
  href,
  children,
  variant = "header",
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof styles;
}) {
  const pathname = usePathname();
  const requestType = useSearchParams().get("type");
  const active = isNavActive(href, pathname, requestType);

  return (
    <Link href={href} className={active ? styles[variant].active : styles[variant].idle} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}
