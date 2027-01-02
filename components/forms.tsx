"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { defaultPartnerIntro, partnerRequests } from "@/content/programs";
import { requestKinds } from "@/content/requests";
import { AddressFields } from "@/components/AddressFields";
import { describeBlocks, type ScheduleBlock } from "@/lib/availability";
import { referrerRoles, site } from "@/content/site";
import { addressTypes, attestationLabel, attestationText, qualifyingReasons } from "@/content/compliance";
import { feePlans, formatDollars, memberships } from "@/content/pricing";
import { barbers, crowdMixes, eventKindIds, eventServiceChoices, massageRate, nailRate, type CrowdMixId, type EventServiceId } from "@/content/event-services";
import { eventEstimate } from "@/lib/event-pricing";
import {
  submitBooking,
  submitEvent,
  submitMembership,
  submitReferral,
  submitVendor,
} from "@/lib/actions";
import { NOT_CONFIGURED_MESSAGE, type ActionResult, type FieldErrors } from "@/lib/types";
import {
  validateBooking,
  validateEvent,
  validateMembership,
  validateReferral,
  validateVendor,
  fieldMax,
} from "@/lib/validators";

function Field({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm text-white" htmlFor={name}>
      <span className="mb-2 block font-medium">{label}</span>
      {children}
      {error ? (
        <span id={`${name}-error`} className="mt-2 block text-sm text-[#ffb4b4]">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function inputProps(name: string, error?: string) {
  return {
    id: name,
    name,
    maxLength: fieldMax[name],
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${name}-error` : undefined,
  } as const;
}

function Notice({ result, errors }: { result: ActionResult | null; errors: FieldErrors }) {
  if (!result) return null;
  if (result.ok) {
    return (
      <div role="status" className="rounded-2xl border border-sun/40 bg-sun/10 px-4 py-3 text-sm leading-6 text-white">
        <p className="font-semibold">
          Request received{result.id !== "received" ? ` · reference ${result.id.slice(0, 8)}` : ""}.
        </p>
        <p className="mt-1">
          {result.detail ?? "Mike calls or texts to confirm the time and the total. Nothing is charged before that."}
          {result.checkoutUrl ? " Continue to checkout." : ""}
        </p>
        <p className="mt-1">
          Questions? Call or text{" "}
          <a href={site.phoneHref} className="text-sun underline underline-offset-2">
            {site.phone}
          </a>
          .
        </p>
      </div>
    );
  }
  // Phone and email share one "add one of these" message; list it once.
  const problems = Object.entries(errors).filter(([, message], index, all) => all.findIndex(([, other]) => other === message) === index);
  if (Object.keys(result.fieldErrors ?? {}).length && !problems.length) return null;
  return (
    <div role="alert" className="rounded-2xl border border-[#ffb4b4]/40 bg-[#ffb4b4]/10 px-4 py-3 text-sm leading-6 text-white">
      <p>{problems.length ? `Fix ${problems.length === 1 ? "this" : `these ${problems.length}`} to send the request:` : result.error}</p>
      {problems.length ? (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {problems.map(([name, message]) => (
            <li key={name}>
              <button type="button" className="text-left align-top underline decoration-[#ffb4b4]/60 underline-offset-2" onClick={() => focusField(name)}>
                {message}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function focusField(name: string) {
  const field = document.getElementById(name) ?? document.querySelector<HTMLElement>(`[name="${name}"]`);
  field?.scrollIntoView({ block: "center" });
  field?.focus({ preventScroll: true });
}

function ConfigBanner({ configured }: { configured: boolean }) {
  if (configured) return null;
  return (
    <p className="rounded-2xl border border-gold/40 bg-card px-4 py-3 text-sm leading-6 text-muted">
      {NOT_CONFIGURED_MESSAGE}
    </p>
  );
}

function QueryPrefill({ fields }: { fields: { id: string; param: string; allowed: string[] }[] }) {
  const params = useSearchParams();
  const applied = useRef(false);
  const signature = fields.map((field) => `${field.id}:${field.param}:${field.allowed.join(",")}`).join("|");
  useEffect(() => {
    if (applied.current) return;
    applied.current = true;
    for (const field of fields) {
      const value = params.get(field.param) ?? "";
      if (!field.allowed.includes(value)) continue;
      const element = document.getElementById(field.id);
      if (element instanceof HTMLSelectElement || element instanceof HTMLInputElement) {
        element.value = value;
        element.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  }, [params, fields, signature]);
  return null;
}

function MinToday({ id }: { id: string }) {
  useEffect(() => {
    const field = document.getElementById(id);
    if (!(field instanceof HTMLInputElement)) return;
    field.min = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  }, [id]);
  return null;
}

function BillingConsent({ error, plan }: { error?: string; plan?: { name: string; priceCents: number; cadence: string } }) {
  return (
    <div>
      <label className="check-row text-sm leading-6 text-white" htmlFor="billingConsent">
        <input
          id="billingConsent"
          name="billingConsent"
          type="checkbox"
          className="mt-1 h-5 w-5 shrink-0 accent-sun"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "billingConsent-error" : undefined}
        />
        <span>
          {plan
            ? `I agree that ${plan.name} costs ${formatDollars(plan.priceCents)} ${plan.cadence === "monthly" ? "a month" : plan.cadence} and renews every month until I cancel, and that I can cancel online before the next charge.`
            : "I agree this care plan renews every month at the price shown until I cancel, and that I can cancel online before the next charge."}{" "}
          <Link href="/memberships/terms" className="text-sun hover:underline">
            Care plan terms
          </Link>
        </span>
      </label>
      {error ? (
        <p id="billingConsent-error" className="mt-2 pl-8 text-sm text-[#ffb4b4]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function FormFoot({
  pending,
  label,
  note,
  locked = false,
  lockedNote,
  fixId,
  cancellation = true,
}: {
  pending: boolean;
  /** Partner, referral and vendor forms book no appointment, so the fee policy does not apply. */
  cancellation?: boolean;
  label: string;
  /** Field the locked note jumps to, so the person can fix what is missing. */
  fixId?: string;
  note?: string;
  locked?: boolean;
  lockedNote?: string;
}) {
  return (
    <div className="space-y-3">
      {cancellation ? <p className="text-sm leading-6 text-muted">{site.cancellation}</p> : null}
      {locked !== undefined && lockedNote ? (
        <p className="text-sm leading-6 text-muted">
          If you give a mobile number, {site.name} texts visit updates to it. Message and data rates may apply. Reply STOP to opt out.
        </p>
      ) : null}
      <p className="text-sm leading-6 text-muted">
        {note ?? "Nothing is charged from this form. Mike confirms the time and the price first."}{" "}
        <Link href="/privacy" className="text-sun hover:underline">
          Privacy policy
        </Link>
      </p>
      <button
        type="submit"
        disabled={pending || locked}
        aria-describedby={locked && lockedNote ? "submit-locked" : undefined}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-sun px-6 font-semibold text-ink sm:w-auto disabled:cursor-not-allowed disabled:opacity-45"
      >
        {pending ? "Sending…" : label}
      </button>
      {locked && lockedNote ? (
        <p id="submit-locked" className="text-sm leading-6 text-muted">
          {fixId ? (
            <button
              type="button"
              onClick={() => {
                const field = document.getElementById(fixId);
                field?.scrollIntoView({ block: "center", behavior: "smooth" });
                field?.focus({ preventScroll: true });
              }}
              className="inline-flex min-h-11 items-center text-left text-sun underline-offset-4 hover:underline"
            >
              {lockedNote}
            </button>
          ) : (
            lockedNote
          )}
        </p>
      ) : null}
    </div>
  );
}

function Honeypot() {
  return (
    <div className="absolute left-[-9999px] h-0 w-0 overflow-hidden" aria-hidden>
      <label>
        Company website
        <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function useForm<T>(
  validate: (raw: unknown) => { ok: true; value: T } | { ok: false; fieldErrors: FieldErrors },
  action: (value: T) => Promise<ActionResult>,
  onSuccess?: () => void,
) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);

  // Puts errors in page order and jumps to the first one; an error with no field still shows in the summary.
  function showErrors(form: HTMLFormElement, fieldErrors: FieldErrors) {
    const names = Array.from(form.elements, (element) => (element as HTMLInputElement).name);
    const ordered = Object.fromEntries(
      Object.entries(fieldErrors).sort(([a], [b]) => (names.indexOf(a) >>> 0) - (names.indexOf(b) >>> 0)),
    );
    setErrors(ordered);
    const first = Object.keys(ordered)[0];
    window.setTimeout(() => (first && names.includes(first) ? focusField(first) : form.scrollIntoView({ block: "start" })), 0);
    return ordered;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const raw = Object.fromEntries(new FormData(form).entries());
    for (const element of Array.from(form.elements)) {
      if (element instanceof HTMLInputElement && element.type === "checkbox") {
        raw[element.name] = element.checked ? "true" : "";
      }
    }
    const parsed = validate(raw);
    if (!parsed.ok) {
      setResult({ ok: false, code: "validation", error: "Check the highlighted fields.", fieldErrors: showErrors(form, parsed.fieldErrors) });
      return;
    }
    setErrors({});
    setPending(true);
    const next = await action(parsed.value);
    setPending(false);
    if (!next.ok && next.fieldErrors) setResult({ ...next, fieldErrors: showErrors(form, next.fieldErrors) });
    else setResult(next);
    // The result shows at the top of the form, so bring it into view (phone users are at the submit button).
    if (next.ok || !next.fieldErrors) form.scrollIntoView({ block: "start" });
    if (next.ok && next.checkoutUrl) {
      window.location.assign(next.checkoutUrl);
      return;
    }
    if (next.ok) {
      form.reset();
      onSuccess?.();
    }
  }

  // Editing a field clears its error, so only what is still wrong stays highlighted.
  function clearError(event: FormEvent<HTMLFormElement>) {
    dropErrors([(event.target as HTMLInputElement).name]);
  }

  function dropErrors(names: string[]) {
    if (!names.some((name) => errors[name])) return;
    setErrors(Object.fromEntries(Object.entries(errors).filter(([name]) => !names.includes(name))));
  }

  return { errors, result, pending, onSubmit, clearError, dropErrors };
}

function IntakeFields({
  errors,
  reason,
  addressType,
  onReason,
  onAddressType,
}: {
  errors: FieldErrors;
  reason: string;
  addressType: string;
  onReason: (value: string) => void;
  onAddressType: (value: string) => void;
}) {
  return (
    <fieldset className="intake space-y-5">
      <legend className="step-label">Step 1 · Eligibility intake</legend>
      <p className="text-sm leading-6 text-muted">
        Out-of-shop visits are only for people who cannot get to a barbershop. Answer these two questions before choosing a time.
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Qualifying reason" name="qualifyingReason" error={errors.qualifyingReason}>
          <select
            {...inputProps("qualifyingReason", errors.qualifyingReason)}
            value={reason}
            onChange={(event) => onReason(event.target.value)}
            required
          >
            <option value="" disabled>
              Choose one
            </option>
            {qualifyingReasons.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Service address type" name="serviceAddressType" error={errors.serviceAddressType}>
          <select
            {...inputProps("serviceAddressType", errors.serviceAddressType)}
            value={addressType}
            onChange={(event) => onAddressType(event.target.value)}
            required
          >
            <option value="" disabled>
              Choose one
            </option>
            {addressTypes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </fieldset>
  );
}

function PillToggle({
  name,
  value,
  label,
  selected,
  onSelect,
}: {
  name: string;
  value: string;
  label: string;
  selected: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <label
      className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-sun ${
        selected ? "border-sun bg-sun/15 text-white" : "border-white/25 bg-white/[0.04] text-soft hover:border-gold/70 hover:text-white"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        className="sr-only"
        checked={selected}
        onChange={() => onSelect(value)}
      />
      {label}
    </label>
  );
}

function PersonQuestions({
  veteran,
  disability,
  onVeteran,
  onDisability,
}: {
  veteran: string;
  disability: string;
  onVeteran: (value: string) => void;
  onDisability: (value: string) => void;
}) {
  return (
    <div className="space-y-4 border-t border-white/10 pt-5">
      <p className="text-sm leading-6 text-muted">Two optional questions about the person receiving the cut. Skip them if you like.</p>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-white">Are you a veteran?</legend>
        <div className="flex flex-wrap gap-2">
          <PillToggle name="isVeteran" value="yes" label="Yes" selected={veteran === "yes"} onSelect={onVeteran} />
          <PillToggle name="isVeteran" value="no" label="No" selected={veteran === "no"} onSelect={onVeteran} />
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-white">Do you have a disability?</legend>
        <div className="flex flex-wrap gap-2">
          <PillToggle name="hasDisability" value="yes" label="Yes" selected={disability === "yes"} onSelect={onDisability} />
          <PillToggle name="hasDisability" value="no" label="No" selected={disability === "no"} onSelect={onDisability} />
          <PillToggle
            name="hasDisability"
            value="prefer_not_to_say"
            label="Prefer not to say"
            selected={disability === "prefer_not_to_say"}
            onSelect={onDisability}
          />
        </div>
      </fieldset>
    </div>
  );
}

function DateNote({ blocks, className = "mt-2" }: { blocks: ScheduleBlock[]; className?: string }) {
  const notes = describeBlocks(blocks);
  if (!notes.length) return null;
  return <p className={`${className} text-sm leading-6 text-muted`}>{notes.join(". ")}.</p>;
}

function EligibilityBox({
  error,
  checked,
  onChange,
}: {
  error?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="attest">
      <p className="text-sm font-semibold text-white">{attestationLabel}</p>
      <label className="check-row mt-3 text-sm leading-6 text-white" htmlFor="eligibilityConfirmed">
        <input
          id="eligibilityConfirmed"
          name="eligibilityConfirmed"
          type="checkbox"
          className="mt-1 h-5 w-5 shrink-0 accent-sun"
          required
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "eligibilityConfirmed-error" : undefined}
        />
        <span>{attestationText}</span>
      </label>
      {error ? (
        <p id="eligibilityConfirmed-error" className="mt-2 pl-8 text-sm text-[#ffb4b4]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

// A signed-in client's saved details, so a repeat booking starts filled in.
export type BookingDefaults = { name?: string; phone?: string; email?: string; reason?: string; addressType?: string; line1?: string; line2?: string; city?: string; state?: string; zip?: string };

export function BookingForm({
  configured,
  plans,
  blocks = [],
  membershipIds,
  defaults,
}: {
  configured: boolean;
  plans?: { id: string; label: string }[];
  blocks?: ScheduleBlock[];
  membershipIds?: string[];
  defaults?: BookingDefaults;
}) {
  const choices = plans ?? feePlans.map((plan) => ({ id: plan.id, label: plan.label }));
  const planIds = membershipIds ?? memberships.map((tier) => tier.id);
  const [onBehalf, setOnBehalf] = useState(false);
  const [membershipPlan, setMembershipPlan] = useState(false);
  const [veteran, setVeteran] = useState("");
  const [disability, setDisability] = useState("");
  const [reason, setReason] = useState(defaults?.reason ?? "");
  const [addressType, setAddressType] = useState(defaults?.addressType ?? "");
  const [attested, setAttested] = useState(false);
  const [addressReset, setAddressReset] = useState(0);
  const screened = Boolean(reason && addressType);
  const { errors, result, pending, onSubmit, clearError, dropErrors } = useForm(
    (raw) => validateBooking(raw, { feeIds: choices.map((plan) => plan.id), membershipIds: planIds, blocks }),
    submitBooking,
    () => {
      setOnBehalf(false);
      setMembershipPlan(false);
      setVeteran("");
      setDisability("");
      setReason("");
      setAddressType("");
      setAttested(false);
      setAddressReset((value) => value + 1);
    },
  );
  return (
    <form method="post" onSubmit={onSubmit} onChange={clearError} className="relative space-y-8" noValidate>
      <ConfigBanner configured={configured} />
      <Notice result={result} errors={errors} />
      <Honeypot />
      <Suspense fallback={null}>
        <QueryPrefill
          fields={[
            { id: "feePlan", param: "plan", allowed: choices.map((plan) => plan.id) },
            { id: "qualifyingReason", param: "reason", allowed: qualifyingReasons.map((item) => item.id) },
          ]}
        />
      </Suspense>
      <IntakeFields
        errors={errors}
        reason={reason}
        addressType={addressType}
        onReason={setReason}
        onAddressType={setAddressType}
      />
      <fieldset className="space-y-5" disabled={!screened} aria-describedby={screened ? undefined : "step2-locked"}>
        <legend className="step-label">Step 2 · Visit details</legend>
        {screened ? null : (
          <p id="step2-locked" className="text-sm leading-6 text-muted">
            Complete the eligibility intake to open the calendar.
          </p>
        )}
        <div className={screened ? "space-y-5" : "pointer-events-none space-y-5 opacity-60"}>
          <MinToday id="requestedDate" />
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Name of the person receiving the service" name="clientName" error={errors.clientName}>
              <input {...inputProps("clientName", errors.clientName)} defaultValue={defaults?.name} autoComplete="name" required />
            </Field>
            <Field label="Phone" name="clientPhone" error={errors.clientPhone}>
              <input
                {...inputProps("clientPhone", errors.clientPhone)}
                defaultValue={defaults?.phone}
                type="tel"
                autoComplete="tel"
                aria-describedby={errors.clientPhone ? "clientPhone-error contact-note" : "contact-note"}
              />
            </Field>
            <div className="md:col-span-2">
              <Field label="Email" name="clientEmail" error={errors.clientEmail}>
                <input
                  {...inputProps("clientEmail", errors.clientEmail)}
                  defaultValue={defaults?.email}
                  type="email"
                  autoComplete="email"
                  aria-describedby={errors.clientEmail ? "clientEmail-error contact-note" : "contact-note"}
                />
              </Field>
            </div>
          </div>
          <p id="contact-note" className="-mt-2 text-sm leading-6 text-muted">
            Give a mobile number or an email, so Mike can confirm the visit. A mobile also gets text updates.
          </p>
          {/* Date and time share a row on phones too, so the form is shorter. */}
          <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-3 max-[359px]:grid-cols-1 md:grid-cols-2 md:gap-5">
            <Field label="Preferred date" name="requestedDate" error={errors.requestedDate}>
              <input {...inputProps("requestedDate", errors.requestedDate)} type="date" required />
            </Field>
            <Field label="Preferred time" name="requestedTime" error={errors.requestedTime}>
              <input {...inputProps("requestedTime", errors.requestedTime)} type="time" required />
            </Field>
          </div>
          <DateNote blocks={blocks} className="-mt-2" />
          <AddressFields legend="Service address" errors={errors} resetKey={addressReset} onFill={dropErrors} initial={defaults} />
          <Field label="Visit type" name="feePlan" error={errors.feePlan}>
            <select
              {...inputProps("feePlan", errors.feePlan)}
              defaultValue=""
              required
              onChange={(event) => setMembershipPlan(planIds.includes(event.target.value))}
            >
              <option value="" disabled>
                Choose one
              </option>
              {choices.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.label}
                </option>
              ))}
            </select>
          </Field>
          <p className="text-sm leading-6 text-muted">
            A single home visit starts at {site.houseCallFrom}. Distance and time of day can add to that, and Mike confirms the total before the visit. Choosing a care plan puts this visit on that plan.
          </p>
          <label className="check-row text-sm leading-6" htmlFor="bookingOnBehalf">
            <input
              id="bookingOnBehalf"
              name="bookingOnBehalf"
              type="checkbox"
              className="mt-1 h-5 w-5 accent-sun"
              checked={onBehalf}
              onChange={(event) => setOnBehalf(event.target.checked)}
            />
            <span>I am a caregiver, case manager, social worker, nurse, or VA coordinator booking for this person.</span>
          </label>
          {onBehalf ? (
            <fieldset className="space-y-5 rounded-2xl border border-white/10 p-4">
              <legend className="px-2 text-xs font-medium uppercase tracking-[0.16em] text-gold">Caregiver or referrer</legend>
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Your name" name="referrerName" error={errors.referrerName}>
                  <input {...inputProps("referrerName", errors.referrerName)} required={onBehalf} />
                </Field>
                <Field label="Organization" name="referrerOrganization" error={errors.referrerOrganization}>
                  <input {...inputProps("referrerOrganization", errors.referrerOrganization)} />
                </Field>
                <Field label="Role" name="referrerRole" error={errors.referrerRole}>
                  <select {...inputProps("referrerRole", errors.referrerRole)} defaultValue="" required={onBehalf}>
                    <option value="" disabled>
                      Choose a role
                    </option>
                    {referrerRoles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Your phone or email" name="referrerContact" error={errors.referrerContact}>
                  <input {...inputProps("referrerContact", errors.referrerContact)} required={onBehalf} />
                </Field>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Pay by</legend>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="paymentMethod" value="invoice" className="accent-sun" required={onBehalf} />
                    Invoice
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" name="paymentMethod" value="voucher" className="accent-sun" />
                    Voucher
                  </label>
                </div>
                {errors.paymentMethod ? <p className="mt-2 text-sm text-[#ffb4b4]">{errors.paymentMethod}</p> : null}
              </fieldset>
            </fieldset>
          ) : (
            <input type="hidden" name="paymentMethod" value="pending_card" />
          )}
          <PersonQuestions veteran={veteran} disability={disability} onVeteran={setVeteran} onDisability={setDisability} />
          <Field label="Notes for the barber" name="notes" error={errors.notes}>
            <textarea {...inputProps("notes", errors.notes)} rows={4} placeholder="Room or unit, parking, sensory needs, and who will be there." />
          </Field>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="step-label">Step 3 · Certification</legend>
        <EligibilityBox error={errors.eligibilityConfirmed} checked={attested} onChange={setAttested} />
        {membershipPlan && !onBehalf ? <BillingConsent error={errors.billingConsent} /> : null}
      </fieldset>
      <FormFoot
        pending={pending}
        label="Confirm Appointment"
        locked={!attested || !screened}
        lockedNote={!screened ? "Complete the eligibility intake first." : "Check the certification to confirm."}
        fixId={!reason ? "qualifyingReason" : !addressType ? "serviceAddressType" : "eligibilityConfirmed"}
        note="Nothing is charged on this form. Mike reviews the intake and confirms the time and total first. A care plan continues to Stripe after you accept its terms."
      />
    </form>
  );
}

export function MembershipForm({
  configured,
  plans,
  blocks = [],
}: {
  configured: boolean;
  plans?: { id: string; name: string; priceCents: number; cadence: string; cuts: string; summary?: string }[];
  blocks?: ScheduleBlock[];
}) {
  const choices =
    plans ??
    memberships.map((tier) => ({
      id: tier.id,
      name: tier.name,
      priceCents: tier.priceMonthlyCents,
      cadence: "monthly",
      cuts: tier.cuts,
      summary: tier.summary,
    }));
  const [veteran, setVeteran] = useState("");
  const [disability, setDisability] = useState("");
  const [reason, setReason] = useState("");
  const [addressType, setAddressType] = useState("");
  const [attested, setAttested] = useState(false);
  const [addressReset, setAddressReset] = useState(0);
  const [tierId, setTierId] = useState("");
  const chosenTier = choices.find((tier) => tier.id === tierId);
  const screened = Boolean(reason && addressType);
  const { errors, result, pending, onSubmit, clearError, dropErrors } = useForm(
    (raw) => validateMembership(raw, { tierIds: choices.map((tier) => tier.id), blocks }),
    submitMembership,
    () => {
      setTierId("");
      setVeteran("");
      setDisability("");
      setReason("");
      setAddressType("");
      setAttested(false);
      setAddressReset((value) => value + 1);
    },
  );

  return (
    <form method="post" onSubmit={onSubmit} onChange={clearError} className="relative space-y-5" noValidate>
      <ConfigBanner configured={configured} />
      <Notice result={result} errors={errors} />
      <Honeypot />
      <MinToday id="firstVisitDate" />
      <Suspense fallback={null}>
        <QueryPrefill
          fields={[
            { id: "tierId", param: "plan", allowed: choices.map((tier) => tier.id) },
            { id: "tierId", param: "tier", allowed: choices.map((tier) => tier.id) },
          ]}
        />
      </Suspense>
      <IntakeFields
        errors={errors}
        reason={reason}
        addressType={addressType}
        onReason={setReason}
        onAddressType={setAddressType}
      />
      <fieldset className="space-y-5" disabled={!screened} aria-describedby={screened ? undefined : "step2-locked"}>
      <legend className="step-label">Step 2 · Plan and first visit</legend>
      {screened ? null : (
        <p id="step2-locked" className="text-sm leading-6 text-muted">
          Complete the eligibility intake to open the calendar.
        </p>
      )}
      <div className={screened ? "space-y-5" : "pointer-events-none space-y-5 opacity-60"}>
      <Field label="Care plan" name="tierId" error={errors.tierId}>
        <select {...inputProps("tierId", errors.tierId)} defaultValue="" required onChange={(event) => setTierId(event.target.value)}>
          <option value="" disabled>
            Choose a care plan
          </option>
          {choices.map((tier) => (
            <option key={tier.id} value={tier.id}>
              {tier.name} · {formatDollars(tier.priceCents)}/{tier.cadence === "monthly" ? "mo" : tier.cadence} · {tier.cuts}
            </option>
          ))}
        </select>
      </Field>
      <p className="-mt-3 text-sm leading-6 text-muted">
        {chosenTier?.summary ? `${chosenTier.summary} ` : "Not sure which plan fits? "}
        <Link href={`/memberships${chosenTier ? `#${chosenTier.id}` : ""}`} className="text-sun hover:underline">
          Compare plans
        </Link>
      </p>
      {/* On phones the box loses its side borders and padding, so the date and time inputs are as wide as on the book form. */}
      <fieldset className="space-y-5 rounded-2xl border border-white/10 p-4 max-sm:rounded-none max-sm:border-x-0 max-sm:px-0">
        <legend className="px-2 text-[11px] uppercase tracking-[0.2em] text-gold max-sm:px-0 max-sm:pr-2">First visit</legend>
        <p className="text-sm leading-6 text-muted">
          This visit is held on the calendar and counts toward the plan. Later visits use the home-visit form with this email.
        </p>
        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-3 max-[359px]:grid-cols-1 md:grid-cols-2 md:gap-5">
          <Field label="Date" name="firstVisitDate" error={errors.firstVisitDate}>
            <input {...inputProps("firstVisitDate", errors.firstVisitDate)} type="date" required />
          </Field>
          <Field label="Time" name="firstVisitTime" error={errors.firstVisitTime}>
            <input {...inputProps("firstVisitTime", errors.firstVisitTime)} type="time" required />
          </Field>
        </div>
        <DateNote blocks={blocks} className="-mt-2" />
      </fieldset>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Field label="Name of the person receiving the service" name="fullName" error={errors.fullName}>
            <input {...inputProps("fullName", errors.fullName)} autoComplete="name" required />
          </Field>
        </div>
        <Field label="Email" name="email" error={errors.email}>
          <input {...inputProps("email", errors.email)} type="email" autoComplete="email" required />
        </Field>
        <Field label="Phone" name="phone" error={errors.phone}>
          <input {...inputProps("phone", errors.phone)} type="tel" autoComplete="tel" required />
        </Field>
      </div>
      <AddressFields legend="Service address" errors={errors} resetKey={addressReset} onFill={dropErrors} />
      <PersonQuestions veteran={veteran} disability={disability} onVeteran={setVeteran} onDisability={setDisability} />
      <Field label="Notes for the barber" name="householdNotes" error={errors.householdNotes}>
        <textarea {...inputProps("householdNotes", errors.householdNotes)} rows={3} placeholder="Room or unit, parking, sensory needs, and who will be there." />
      </Field>
      </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className="step-label">Step 3 · Certification</legend>
        <EligibilityBox error={errors.eligibilityConfirmed} checked={attested} onChange={setAttested} />
        <BillingConsent error={errors.billingConsent} plan={chosenTier} />
      </fieldset>
      <FormFoot
        pending={pending}
        locked={!attested || !screened}
        lockedNote={!screened ? "Complete the eligibility intake first." : "Check the certification to confirm."}
        fixId={!reason ? "qualifyingReason" : !addressType ? "serviceAddressType" : "eligibilityConfirmed"}
        label="Confirm Appointment"
        note="After you accept the terms, Stripe bills the first month and renews it every month until you cancel. Mike still confirms the visit time."
      />
    </form>
  );
}

function RequestQuery({ onApply }: { onApply: (type: string, detail: string) => void }) {
  const params = useSearchParams();
  const type = params.get("type") ?? "";
  const detail = params.get("detail") ?? "";
  useEffect(() => {
    onApply(type, detail);
  }, [type, detail, onApply]);
  return null;
}


function EventServices({ errors, guests }: { errors: FieldErrors; guests: number }) {
  const [services, setServices] = useState<EventServiceId | "">("");
  const [barberId, setBarberId] = useState<string>(barbers.length === 1 ? barbers[0].id : "");
  const [crowd, setCrowd] = useState<CrowdMixId | "">("");
  const [massage, setMassage] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const choice = eventServiceChoices.find((item) => item.id === services);
  const estimate = services ? eventEstimate({ services, massage, guests: guests || 1, start, end, crowd: crowd || "mix" }) : null;
  return (
    <fieldset className="space-y-5 rounded-2xl border border-white/10 p-5">
      <legend className="step-label px-1">Event services</legend>
      <div>
        <p className="text-sm font-medium text-white">What should the event have?</p>
        <div className="mt-2 flex flex-wrap gap-2" id="services" aria-invalid={errors.services ? true : undefined}>
          {eventServiceChoices.map((item) => (
            <PillToggle key={item.id} name="services" value={item.id} label={item.label} selected={services === item.id} onSelect={(value) => setServices(value as EventServiceId)} />
          ))}
        </div>
        {errors.services ? <p className="mt-2 text-sm text-[#ffb4b4]">{errors.services}</p> : null}
        <label className="check-row mt-3 text-sm">
          <input type="checkbox" name="massage" className="accent-sun" checked={massage} onChange={(event) => setMassage(event.target.checked)} />
          <span>Full spa day: add a chair massage ({formatDollars(massageRate.centsPerHour)} an hour, about {massageRate.servicesPerHour} guests an hour)</span>
        </label>
        {massage ? (
          <label className="check-row mt-2 text-sm">
            <input type="checkbox" name="massageTable" className="accent-sun" />
            <span>Request a massage table too</span>
          </label>
        ) : null}
      </div>
      {choice?.barber ? (
        <div>
          <p className="text-sm font-medium text-white">Choose the barber</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2" id="barberId" aria-invalid={errors.barberId ? true : undefined}>
            {barbers.map((item) => (
              <label
                key={item.id}
                className={`cursor-pointer rounded-xl border p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sun ${barberId === item.id ? "border-sun bg-sun/10" : "border-white/20 hover:border-gold/70"}`}
              >
                <input type="radio" name="barberId" value={item.id} className="sr-only" checked={barberId === item.id} onChange={() => setBarberId(item.id)} />
                <span className="block font-semibold text-white">{item.name}</span>
                <span className="mt-2 flex flex-wrap gap-1.5">
                  {item.skills.map((skill) => (
                    <span key={skill} className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-soft">
                      {skill}
                    </span>
                  ))}
                </span>
              </label>
            ))}
          </div>
          {errors.barberId ? <p className="mt-2 text-sm text-[#ffb4b4]">{errors.barberId}</p> : null}
        </div>
      ) : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Start time" name="startTime" error={errors.startTime}>
          <input {...inputProps("startTime", errors.startTime)} type="time" value={start} onChange={(event) => setStart(event.target.value)} required />
        </Field>
        <Field label="End time" name="endTime" error={errors.endTime}>
          <input {...inputProps("endTime", errors.endTime)} type="time" value={end} onChange={(event) => setEnd(event.target.value)} required />
        </Field>
      </div>
      {choice?.nails ? (
        <div>
          <p className="text-sm font-medium text-white">Who is coming?</p>
          <div className="mt-2 flex flex-wrap gap-2" id="crowd" aria-invalid={errors.crowd ? true : undefined}>
            {crowdMixes.map((item) => (
              <PillToggle key={item.id} name="crowd" value={item.id} label={item.label} selected={crowd === item.id} onSelect={(value) => setCrowd(value as CrowdMixId)} />
            ))}
          </div>
          {errors.crowd ? <p className="mt-2 text-sm text-[#ffb4b4]">{errors.crowd}</p> : null}
        </div>
      ) : null}
      {estimate && (estimate.nails || estimate.massage || estimate.barber) ? (
        <div className="rounded-xl border border-gold/40 bg-sun/[0.06] p-4 text-sm leading-6 text-soft" aria-live="polite">
          <p className="font-semibold text-white">Estimate for {estimate.hours} hours</p>
          <ul className="mt-1 space-y-0.5">
            {estimate.nails ? (
              <li>
                Nails: {estimate.nails.techs} tech{estimate.nails.techs > 1 ? "s" : ""} for about {estimate.nails.clients} guests, {formatDollars(estimate.nails.cents)} ({formatDollars(nailRate.centsPerHour)} an hour each)
                {estimate.nails.overCap ? ". That is more guests than 3 techs can serve, so Mike will talk through options." : ""}
              </li>
            ) : null}
            {estimate.massage ? <li>Chair massage: room for {estimate.massage.capacity} guests, {formatDollars(estimate.massage.cents)}</li> : null}
            {estimate.barber ? <li>Barber time: Mike quotes it when he calls</li> : null}
          </ul>
          {estimate.cents ? <p className="mt-2 text-white">Estimate before barber time: {formatDollars(estimate.cents)}</p> : null}
          <p className="mt-1 text-muted">Nothing is charged now. Mike confirms the total and sends a payment link.</p>
        </div>
      ) : null}
    </fieldset>
  );
}

export function RequestForm({ configured, blocks = [] }: { configured: boolean; blocks?: ScheduleBlock[] }) {
  const [requestType, setRequestType] = useState("");
  const kind = requestKinds.find((item) => item.id === requestType);
  const [detail, setDetail] = useState("");
  const applyQuery = useCallback((type: string, nextDetail: string) => {
    if (!requestKinds.some((item) => item.id === type)) return;
    setRequestType(type);
    const match = requestKinds.find((item) => item.id === type);
    setDetail(match?.details.some((item) => item.id === nextDetail) ? nextDetail : "");
  }, []);
  const [addressReset, setAddressReset] = useState(0);
  const [guests, setGuests] = useState(0);
  const [slots, setSlots] = useState(1);
  const isEvent = eventKindIds.has(requestType);
  const picked = kind?.details.find((item) => item.id === detail);
  const bookHref = picked && "bookHref" in picked ? picked.bookHref : undefined;
  const { errors, result, pending, onSubmit, clearError, dropErrors } = useForm((raw) => validateEvent(raw, { blocks }), submitEvent, () => {
    setGuests(0);
    setSlots(1);
    setRequestType("");
    setDetail("");
    setAddressReset((value) => value + 1);
  });
  return (
    <form method="post" onSubmit={onSubmit} onChange={clearError} className="relative space-y-5" noValidate>
      <ConfigBanner configured={configured} />
      <Notice result={result} errors={errors} />
      <Honeypot />
      <MinToday id="eventDate" />
      <Suspense fallback={null}>
        <RequestQuery onApply={applyQuery} />
      </Suspense>
      <Field label="What are you looking for?" name="requestType" error={errors.requestType}>
        <select
          {...inputProps("requestType", errors.requestType)}
          value={requestType}
          onChange={(event) => {
            setRequestType(event.target.value);
            setDetail("");
          }}
          required
        >
          <option value="" disabled>
            Choose one
          </option>
          {requestKinds.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </Field>
      {kind && kind.details.length > 0 ? (
        <Field label="Which one?" name="detail" error={errors.detail}>
          <select
            {...inputProps("detail", errors.detail)}
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            required
          >
            <option value="" disabled>
              Choose one
            </option>
            {kind.details.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      {bookHref ? (
        <p role="status" className="rounded-2xl border border-sun/40 bg-sun/10 px-4 py-3 text-sm leading-6 text-white">
          Booking a visit for one person at home? The home-visit form lets you pick the time now.{" "}
          <Link href={bookHref} className="text-sun underline">
            Book a home visit
          </Link>
        </p>
      ) : null}
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Your name" name="contactName" error={errors.contactName}>
          <input {...inputProps("contactName", errors.contactName)} autoComplete="name" required />
        </Field>
        <Field label="Organization (optional)" name="organization" error={errors.organization}>
          <input {...inputProps("organization", errors.organization)} placeholder="Team, school, or venue" autoComplete="organization" />
        </Field>
        <Field label="Email" name="email" error={errors.email}>
          <input {...inputProps("email", errors.email)} type="email" autoComplete="email" required />
        </Field>
        <Field label="Phone" name="phone" error={errors.phone}>
          <input {...inputProps("phone", errors.phone)} type="tel" autoComplete="tel" required />
        </Field>
        <Field label="Preferred date" name="eventDate" error={errors.eventDate}>
          <input {...inputProps("eventDate", errors.eventDate)} type="date" required />
          <DateNote blocks={blocks} />
        </Field>
        {/* Two short number fields share a row, on phones too; on desktop they sit beside the date. */}
        <div className={isEvent ? undefined : "grid grid-cols-2 items-end gap-3 md:gap-5"}>
          {isEvent ? null : (
            <Field label="Number of 4-hour slots" name="slotCount" error={errors.slotCount}>
              <input {...inputProps("slotCount", errors.slotCount)} type="number" inputMode="numeric" min={1} max={24} defaultValue={1} onChange={(event) => setSlots(Number(event.target.value) || 1)} required />
            </Field>
          )}
          <Field label={isEvent ? "Rough attendance" : "Estimated headcount"} name="guestCount" error={errors.guestCount}>
            <input {...inputProps("guestCount", errors.guestCount)} type="number" inputMode="numeric" min={1} max={500} onChange={(event) => setGuests(Number(event.target.value) || 0)} required />
          </Field>
        </div>
      </div>
      {isEvent ? <EventServices key={addressReset} errors={errors} guests={guests} /> : null}
      <fieldset className={isEvent || slots < 2 ? "hidden" : "space-y-3"} disabled={isEvent || slots < 2}>
        <legend className="text-sm font-medium text-white">How should the {slots} slots sit?</legend>
        <p className="text-sm leading-6 text-muted">Back-to-back covers a longer day. At the same time puts more chairs in the room at once.</p>
        <label className="check-row text-sm">
          <input type="radio" name="slotArrangement" value="back_to_back" className="accent-sun" required />
          <span>Back-to-back</span>
        </label>
        <label className="check-row text-sm">
          <input type="radio" name="slotArrangement" value="concurrent" className="accent-sun" />
          <span>At the same time</span>
        </label>
        {errors.slotArrangement ? <p className="text-sm text-[#ffb4b4]">{errors.slotArrangement}</p> : null}
      </fieldset>
      <AddressFields legend="Location" errors={errors} resetKey={addressReset} onFill={dropErrors} />
      <Field label="Notes" name="notes" error={errors.notes}>
        <textarea {...inputProps("notes", errors.notes)} rows={4} placeholder="Access, timing, or anything Mike should know before he calls." />
      </Field>
      <FormFoot pending={pending} label="Send this request" cancellation={false} />
    </form>
  );
}

function ReferralQuery({ onApply }: { onApply: (type: string) => void }) {
  const params = useSearchParams();
  const type = params.get("type") ?? "";
  useEffect(() => {
    onApply(type);
  }, [type, onApply]);
  return null;
}

export function ReferralForm({ configured }: { configured: boolean }) {
  const [requestType, setRequestType] = useState("");
  const applyQuery = useCallback((type: string) => {
    if (partnerRequests.some((item) => item.value === type)) setRequestType(type);
  }, []);
  const selected = partnerRequests.find((item) => item.value === requestType);
  const groups = partnerRequests.reduce<string[]>((names, item) => {
    if (!names.includes(item.group)) names.push(item.group);
    return names;
  }, []);
  const [addressReset, setAddressReset] = useState(0);
  const { errors, result, pending, onSubmit, clearError, dropErrors } = useForm(validateReferral, submitReferral, () => {
    setAddressReset((value) => value + 1);
  });

  return (
    <form method="post" onSubmit={onSubmit} onChange={clearError} className="relative space-y-5" noValidate>
      <div>
        <h2 className="font-display text-3xl leading-none tracking-tight">
          {selected?.heading ?? "Caregiver or facility request"}
        </h2>
        <p className="mt-3 text-base leading-7 text-muted">{selected?.intro ?? defaultPartnerIntro}</p>
      </div>
      <ConfigBanner configured={configured} />
      <Notice result={result} errors={errors} />
      <Honeypot />
      <Suspense fallback={null}>
        <ReferralQuery onApply={applyQuery} />
      </Suspense>
      <input type="hidden" name="program" value={selected?.program ?? ""} />
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Request type" name="requestType" error={errors.requestType ?? errors.program}>
          <select
            {...inputProps("requestType", errors.requestType ?? errors.program)}
            value={requestType}
            onChange={(event) => {
              setRequestType(event.target.value);
              dropErrors(["program"]);
            }}
            required
          >
            <option value="" disabled>
              Choose a request
            </option>
            {groups.map((group) => (
              <optgroup key={group} label={group}>
                {partnerRequests
                  .filter((item) => item.group === group)
                  .map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label="Your name" name="contactName" error={errors.contactName}>
          <input {...inputProps("contactName", errors.contactName)} required />
        </Field>
        <Field label="Organization" name="organization" error={errors.organization}>
          <input {...inputProps("organization", errors.organization)} />
        </Field>
        <Field label="Email" name="email" error={errors.email}>
          <input {...inputProps("email", errors.email)} type="email" />
        </Field>
        <Field label="Phone" name="phone" error={errors.phone}>
          <input {...inputProps("phone", errors.phone)} type="tel" />
        </Field>
        <Field label="Site name" name="siteName" error={errors.siteName}>
          <input {...inputProps("siteName", errors.siteName)} />
        </Field>
      </div>
      <AddressFields legend="Site or visit address" errors={errors} resetKey={addressReset} onFill={dropErrors} />
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Preferred date" name="preferredDate" error={errors.preferredDate}>
          <input {...inputProps("preferredDate", errors.preferredDate)} type="date" />
        </Field>
        <Field label="About how many people" name="headcount" error={errors.headcount}>
          <input {...inputProps("headcount", errors.headcount)} />
        </Field>
      </div>
      <Field label="What do you need?" name="message" error={errors.message}>
        <textarea {...inputProps("message", errors.message)} rows={4} required />
      </Field>
      <FormFoot pending={pending} label="Send this request" cancellation={false} />
    </form>
  );
}

export function VendorForm({ configured }: { configured: boolean }) {
  const { errors, result, pending, onSubmit, clearError } = useForm(validateVendor, submitVendor);
  return (
    <form method="post" onSubmit={onSubmit} onChange={clearError} className="relative space-y-5" noValidate>
      <ConfigBanner configured={configured} />
      <Notice result={result} errors={errors} />
      <Honeypot />
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Organization" name="organization" error={errors.organization}>
          <input {...inputProps("organization", errors.organization)} required />
        </Field>
        <Field label="Your name" name="contactName" error={errors.contactName}>
          <input {...inputProps("contactName", errors.contactName)} required />
        </Field>
        <Field label="Title" name="title" error={errors.title}>
          <input {...inputProps("title", errors.title)} required />
        </Field>
        <Field label="Organization type" name="organizationType" error={errors.organizationType}>
          <select {...inputProps("organizationType", errors.organizationType)} defaultValue="foundation">
            <option value="foundation">Foundation</option>
            <option value="case_management">Case management</option>
            <option value="housing">Housing</option>
            <option value="va">VA / SSVF</option>
            <option value="school">School or rec center</option>
            <option value="health">Health system</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <Field label="Work email" name="email" error={errors.email}>
          <input {...inputProps("email", errors.email)} type="email" required />
        </Field>
        <Field label="Phone" name="phone" error={errors.phone}>
          <input {...inputProps("phone", errors.phone)} type="tel" required />
        </Field>
      </div>
      <Field label="Counties you cover" name="counties" error={errors.counties}>
        <input {...inputProps("counties", errors.counties)} placeholder="Philadelphia, Montgomery, Chester" required />
      </Field>
      <Field label="Populations you serve" name="populations" error={errors.populations}>
        <input {...inputProps("populations", errors.populations)} />
      </Field>
      <label className="check-row text-sm">
        <input type="checkbox" name="needsCoi" className="accent-sun" />
        <span>We need a certificate of insurance</span>
      </label>
      <label className="check-row text-sm">
        <input type="checkbox" name="needsW9" className="accent-sun" />
        <span>We need a W-9</span>
      </label>
      <Field label="What should a partnership cover?" name="message" error={errors.message}>
        <textarea {...inputProps("message", errors.message)} rows={4} required />
      </Field>
      <FormFoot pending={pending} label="Submit vendor intake" cancellation={false} />
    </form>
  );
}
