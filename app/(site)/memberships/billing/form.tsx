"use client";

import { useActionState } from "react";
import { openMembershipBilling } from "@/lib/billing-actions";

export function BillingForm() {
  const [state, action, pending] = useActionState(openMembershipBilling, null);
  return (
    <form action={action} className="space-y-5">
      {state?.message ? <p className="text-sm leading-6 text-[#ffb4b4]">{state.message}</p> : null}
      <label className="block text-sm text-white" htmlFor="email">
        Email on the membership
        <input id="email" name="email" type="email" required autoComplete="email" className="mt-2" />
      </label>
      <label className="block text-sm text-white" htmlFor="phone">
        Phone on the membership
        <input id="phone" name="phone" type="tel" required autoComplete="tel" className="mt-2" />
      </label>
      <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center rounded-full bg-sun px-6 font-semibold text-ink disabled:opacity-60">
        {pending ? "Opening…" : "Open billing"}
      </button>
    </form>
  );
}
