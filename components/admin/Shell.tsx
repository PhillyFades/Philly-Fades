"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOut } from "@/lib/admin/actions";

const sections = [
  ["", "Dashboard"],
  ["/bookings", "Bookings"],
  ["/memberships", "Memberships"],
  ["/requests", "Requests"],
  ["/calendar", "Calendar"],
  ["/content", "Content"],
  ["/prices", "Prices"],
  ["/account", "Account"],
] as const;

export function AdminShell({ email, basePath, children }: { email: string; basePath: string; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = sections.map(([suffix, label]) => ({ href: `${basePath}${suffix}`, label }));

  return (
    <div className="admin-ui min-h-screen bg-ink lg:grid lg:grid-cols-[240px_1fr]">
      <aside className={`${open ? "block" : "hidden"} border-b border-white/10 bg-card lg:block lg:border-b-0 lg:border-r`}>
        <div className="px-5 py-6">
          <p className="font-display text-xl leading-none">
            Buzz Boxx <span className="text-sun">PXV</span>
          </p>
          <p className="mt-2 text-xs uppercase tracking-[0.16em] text-gold">Admin</p>
        </div>
        <nav className="flex flex-col gap-1 px-3 pb-6">
          {links.map((link) => {
            const active = link.href === basePath ? pathname === basePath : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-3 py-2 text-sm ${active ? "bg-sun/15 text-sun underline decoration-sun decoration-2 underline-offset-4" : "text-white/85 hover:text-sun"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div>
        <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <button type="button" className="text-sm text-sun lg:hidden" onClick={() => setOpen((value) => !value)}>
            {open ? "Close menu" : "Menu"}
          </button>
          <p className="truncate text-sm text-muted">{email}</p>
          <form action={signOut}>
            <button type="submit" className="text-sm text-white hover:text-sun">
              Sign out
            </button>
          </form>
        </header>
        <main id="main" className="px-4 py-5 sm:px-5">
          {children}
        </main>
      </div>
    </div>
  );
}
