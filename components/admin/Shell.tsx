"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { signOut } from "@/lib/admin/actions";

const groups = [
  {
    label: "Schedule",
    items: [
      ["", "This week"],
      ["/calendar", "Calendar"],
    ],
  },
  {
    label: "People",
    items: [
      ["/bookings", "Home visits"],
      ["/clients", "Clients"],
      ["/memberships", "Care plans"],
      ["/engage", "Engage"],
    ],
  },
  {
    label: "Events",
    items: [
      ["/requests", "Requests"],
      ["/staff", "Staff"],
    ],
  },
  {
    label: "Site",
    items: [
      ["/content", "Content"],
      ["/prices", "Prices"],
      ["/account", "Account"],
    ],
  },
] as const;

export function AdminShell({ email, basePath, children }: { email: string; basePath: string; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = groups.flatMap((group) => group.items.map(([suffix, label]) => ({ href: `${basePath}${suffix}`, label, group: group.label })));
  const current = links.find((link) => (link.href === basePath ? pathname === basePath : pathname === link.href || pathname.startsWith(`${link.href}/`)));

  return (
    <div className="admin-ui admin-canvas min-h-screen text-white lg:grid lg:grid-cols-[240px_1fr]">
      <aside className={`${open ? "fixed inset-0 z-40 block overflow-y-auto" : "hidden"} glass lg:sticky lg:top-0 lg:z-auto lg:block lg:h-screen lg:overflow-y-auto lg:border-r lg:border-line`}>
        <div className="flex items-start justify-between px-5 py-5">
          <div>
            <Logo className="h-14 w-auto" />
            <p className="mt-2 text-xs text-muted">Desk</p>
          </div>
          <button type="button" className="rounded-lg border border-white/20 px-3 py-2 text-sm lg:hidden" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <nav className="flex flex-col px-3 pb-6" aria-label="Desk">
          {groups.map((group) => (
            <div key={group.label} className="mt-3 first:mt-0">
              <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wide text-muted">{group.label}</p>
              {group.items.map(([suffix, label]) => {
                const href = `${basePath}${suffix}`;
                const active = href === basePath ? pathname === basePath : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm ${active ? "bg-white/10 font-medium text-white shadow-[inset_2px_0_0_#f8c800]" : "text-soft hover:bg-white/5 hover:text-white"}`}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
      <div>
        <header className="glass sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-line px-5 py-3">
          <button type="button" className="rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm lg:hidden" onClick={() => setOpen(true)}>
            Menu
          </button>
          <p className="min-w-0 truncate text-sm font-medium">{current?.label ?? "Desk"}</p>
          <div className="ml-auto flex items-center gap-3">
            <p className="hidden truncate text-sm text-muted sm:block">{email}</p>
            <form action={signOut}>
              <button type="submit" className="rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm hover:border-gold">
                Sign out
              </button>
            </form>
          </div>
        </header>
        <main id="main" className="px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
