"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Wordmark } from "@/components/ui";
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
      ["/requests", "Requests"],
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
    <div className="admin-ui admin-canvas min-h-screen text-[#1c1915] lg:grid lg:grid-cols-[240px_1fr]">
      <aside className={`${open ? "fixed inset-0 z-40 block overflow-y-auto" : "hidden"} admin-frost lg:sticky lg:top-0 lg:z-auto lg:block lg:h-screen lg:overflow-y-auto lg:border-r lg:border-white/60`}>
        <div className="flex items-start justify-between px-5 py-5">
          <div>
            <Wordmark stacked className="text-lg text-[#1c1915]" />
            <p className="mt-1 text-xs text-[#6b645c]">Desk</p>
          </div>
          <button type="button" className="rounded-lg border border-[#e4dfd6] px-3 py-2 text-sm lg:hidden" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <nav className="flex flex-col px-3 pb-6" aria-label="Desk">
          {groups.map((group) => (
            <div key={group.label} className="mt-3 first:mt-0">
              <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wide text-[#8a8175]">{group.label}</p>
              {group.items.map(([suffix, label]) => {
                const href = `${basePath}${suffix}`;
                const active = href === basePath ? pathname === basePath : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm ${active ? "bg-[#1c1915] font-medium text-white shadow-sm" : "text-[#1c1915] hover:bg-white/70"}`}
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
        <header className="admin-frost sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/60 px-5 py-3">
          <button type="button" className="rounded-lg border border-[#e4dfd6] bg-white px-3 py-2 text-sm lg:hidden" onClick={() => setOpen(true)}>
            Menu
          </button>
          <p className="min-w-0 truncate text-sm font-medium">{current?.label ?? "Desk"}</p>
          <div className="ml-auto flex items-center gap-3">
            <p className="hidden truncate text-sm text-[#6b645c] sm:block">{email}</p>
            <form action={signOut}>
              <button type="submit" className="rounded-lg border border-[#e4dfd6] bg-white px-3 py-2 text-sm hover:border-[#1c1915]">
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
