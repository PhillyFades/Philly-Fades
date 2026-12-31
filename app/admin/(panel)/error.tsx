"use client";

import Link from "next/link";
import { PageHeading } from "@/components/admin/ui";
import { adminPath } from "@/lib/admin/path";

// A failed load (a database or Stripe hiccup) keeps the desk nav and offers a retry instead of a blank error screen.
export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <PageHeading title="This page did not load" lede="Nothing was changed. It is usually a dropped connection, so try again in a moment." />
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => retry()} className="min-h-10 rounded-full bg-sun px-4 text-sm font-semibold text-ink hover:bg-[#ffd633]">
          Try again
        </button>
        <Link href={adminPath("/")} className="inline-flex min-h-9 items-center text-sm text-sun hover:underline">
          Back to the desk
        </Link>
      </div>
    </>
  );
}
