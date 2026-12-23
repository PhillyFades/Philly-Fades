"use client";

import { useActionState, useState, type ReactNode } from "react";
import { addressTypes, attestationLabel, attestationText, qualifyingReasons } from "@/content/compliance";
import { acceptAccountLink, openAccountBilling, payForPlan, requestPasswordReset, saveAccount, signInClient } from "@/lib/account-actions";
import type { ClientAccount } from "@/lib/accounts";

type Action = (state: { message: string } | null, formData: FormData) => Promise<{ message: string } | null>;

function Form({ action, label, busy, children, tone = "error" }: { action: Action; label: string; busy: string; children: ReactNode; tone?: "error" | "info" }) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className="space-y-5">
      {children}
      {state?.message ? (
        <p role="status" className={`text-sm leading-6 ${tone === "info" ? "text-soft" : "text-[#ffb4b4]"}`}>
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center rounded-full bg-sun px-6 font-semibold text-ink disabled:opacity-60">
        {pending ? busy : label}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm text-white">
      {label}
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

// Lets someone check a password before sending it; many clients type on a phone.
function ShowPassword({ shown, onChange }: { shown: boolean; onChange: (shown: boolean) => void }) {
  return (
    <label className="check-row min-h-11 items-center text-sm text-soft">
      <input type="checkbox" checked={shown} onChange={(event) => onChange(event.target.checked)} />
      <span>Show password</span>
    </label>
  );
}

export function WelcomeForm({ token, type }: { token: string; type: string }) {
  return (
    <Form action={acceptAccountLink} label="Continue" busy="Opening…">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="type" value={type} />
    </Form>
  );
}

export function SignInForm() {
  const [shown, setShown] = useState(false);
  return (
    <Form action={signInClient} label="Sign in" busy="Signing in…">
      <Field label="Email">
        <input name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Password">
        <input name="password" type={shown ? "text" : "password"} required autoComplete="current-password" />
      </Field>
      <ShowPassword shown={shown} onChange={setShown} />
    </Form>
  );
}

export function ResetForm() {
  return (
    <Form action={requestPasswordReset} label="Send me a link" busy="Sending…" tone="info">
      <Field label="Email on your account">
        <input name="email" type="email" required autoComplete="email" />
      </Field>
    </Form>
  );
}

export function ProfileForm({ account, passwordRequired }: { account: ClientAccount; passwordRequired: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <Form action={saveAccount} label={passwordRequired ? "Save and finish" : "Save changes"} busy="Saving…">
      {passwordRequired ? <input type="hidden" name="password_required" value="1" /> : null}
      <fieldset className="space-y-5">
        <legend className="step-label">Password</legend>
        {passwordRequired ? null : <p className="text-sm text-soft">Leave these empty to keep your password.</p>}
        <Field label="Password (at least 8 characters)">
          <input name="password" type={shown ? "text" : "password"} minLength={8} required={passwordRequired} autoComplete="new-password" />
        </Field>
        <Field label="Type it again">
          <input name="confirm" type={shown ? "text" : "password"} minLength={8} required={passwordRequired} autoComplete="new-password" />
        </Field>
        <ShowPassword shown={shown} onChange={setShown} />
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="step-label">Your details</legend>
        <Field label="Name of the person getting the haircut">
          <input name="full_name" required defaultValue={account.name} autoComplete="name" />
        </Field>
        <Field label="Phone">
          <input name="phone" type="tel" required defaultValue={account.phone} autoComplete="tel" />
        </Field>
        <Field label="Street address">
          <input name="address_line1" required defaultValue={account.addressLine1} autoComplete="address-line1" />
        </Field>
        <Field label="Apt, unit or room (optional)">
          <input name="address_line2" defaultValue={account.addressLine2} autoComplete="address-line2" />
        </Field>
        <div className="grid grid-cols-[1fr_5rem_7rem] gap-3">
          <Field label="City">
            <input name="city" required defaultValue={account.city || "Philadelphia"} autoComplete="address-level2" />
          </Field>
          <Field label="State">
            <input name="state" required defaultValue={account.state || "PA"} autoComplete="address-level1" />
          </Field>
          <Field label="ZIP">
            <input name="zip" required inputMode="numeric" defaultValue={account.zip} autoComplete="postal-code" />
          </Field>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="step-label">Eligibility</legend>
        <Field label="Why a home visit is needed">
          <select name="qualifying_reason" required defaultValue={account.reason}>
            <option value="">Choose</option>
            {qualifyingReasons.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Where the visit happens">
          <select name="service_address_type" required defaultValue={account.addressType}>
            <option value="">Choose</option>
            {addressTypes.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Are you a veteran? (optional)">
          <select name="is_veteran" defaultValue={account.isVeteran}>
            <option value="">Prefer not to say</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </Field>
        <Field label="Do you have a disability? (optional)">
          <select name="has_disability" defaultValue={account.hasDisability}>
            <option value="">Choose</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </Field>
        <label className="attest flex gap-3 text-sm leading-6 text-white">
          <input type="checkbox" name="attest" required className="mt-1" />
          <span>
            <strong className="block">{attestationLabel}</strong>
            {attestationText}
          </span>
        </label>
      </fieldset>
    </Form>
  );
}

export function PlanButton({ id, pay }: { id: string; pay: boolean }) {
  return (
    <Form action={pay ? payForPlan : openAccountBilling} label={pay ? "Pay to start the plan" : "Manage billing"} busy="Opening…">
      <input type="hidden" name="id" value={id} />
    </Form>
  );
}
