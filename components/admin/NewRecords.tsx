import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminCheck, AdminCheckRow, AdminField, AdminFields } from "@/components/admin/fields";
import { addressTypes, qualifyingReasons } from "@/content/compliance";
import { formatDollars } from "@/content/pricing";
import { site } from "@/content/site";
import { createBooking, createEventRequest, createMembership, inviteClient, scheduleMembershipVisit } from "@/lib/admin/actions";
import { barbers, crowdMixes, eventServiceChoices, massageRate, nailRate } from "@/content/event-services";
import type { PublicPlan } from "@/lib/cms";

const choose = { value: "", label: "Choose" };

type ClientDefaults = Partial<Record<string, string | null>>;

function ClientFields({ emailRequired = false, client = {} }: { emailRequired?: boolean; client?: ClientDefaults }) {
  return (
    <AdminFields>
      <AdminField label="Client name" name="client_name" span={3} required autoComplete="off" defaultValue={client.client_name} />
      <AdminField label="Phone" name="client_phone" type="tel" inputMode="tel" span={emailRequired ? 3 : undefined} defaultValue={client.client_phone} />
      <AdminField label={emailRequired ? "Email" : "Email (or phone)"} name="client_email" type="email" inputMode="email" span={emailRequired ? 3 : 2} required={emailRequired} defaultValue={client.client_email} />
      <AdminField label="Street address" name="address_line1" span={3} required defaultValue={client.address_line1} />
      <AdminField label="Apt, unit or room" name="address_line2" span={3} defaultValue={client.address_line2} />
      <AdminField label="City" name="city" defaultValue={client.city || "Philadelphia"} required />
      <AdminField label="State" name="state" defaultValue={client.state || "PA"} width="narrow" required />
      <AdminField label="ZIP" name="zip" inputMode="numeric" width="narrow" required defaultValue={client.zip} />
      <AdminField label="Why they need a home visit" name="qualifying_reason" options={[choose, ...qualifyingReasons.map((item) => ({ value: item.id, label: item.label }))]} span={3} required defaultValue={client.qualifying_reason} />
      <AdminField label="Kind of address" name="service_address_type" options={[choose, ...addressTypes.map((item) => ({ value: item.id, label: item.label }))]} span={3} required defaultValue={client.service_address_type} />
    </AdminFields>
  );
}

/** Date and time for a care plan visit; used on the plan page and in the "Add a visit" drawer on Care plans. */
export function MemberVisitForm({ id, date }: { id: string; date?: string }) {
  return (
    <AdminForm action={scheduleMembershipVisit} submitLabel="Add to calendar">
      <input type="hidden" name="id" value={id} />
      <AdminFields>
        <AdminField label="Date" name="visit_date" type="date" width="narrow" defaultValue={date} required />
        <AdminField label="Time" name="visit_time" type="time" width="narrow" required />
      </AdminFields>
    </AdminForm>
  );
}

export function NewBookingDrawer({ date, client, trigger = "New booking" }: { date?: string; client?: ClientDefaults; trigger?: string }) {
  return (
    <EditDrawer title="New home visit" trigger={trigger} tone="primary">
      <AdminForm action={createBooking} submitLabel="Add to calendar">
        <p className="text-sm leading-5 text-muted">
          For a new or returning client. The visit goes on the calendar as scheduled, and the client gets the usual text and email.
        </p>
        <ClientFields client={client} />
        <AdminFields>
          <AdminField label="Date" name="visit_date" type="date" width="narrow" defaultValue={date} required />
          <AdminField label="Time" name="visit_time" type="time" width="narrow" required />
          <AdminField
            label="Payment"
            name="payment_method"
            span={3}
            options={[
              { value: "pending_card", label: "Client pays" },
              { value: "invoice", label: "Invoice a caregiver or agency" },
              { value: "voucher", label: "Voucher" },
            ]}
          />
          <AdminField label="Notes" name="notes" rows={3} span={3} />
        </AdminFields>
      </AdminForm>
    </EditDrawer>
  );
}

export function NewMembershipDrawer({ plans }: { plans: PublicPlan[] }) {
  return (
    <EditDrawer title="New care plan" trigger="New care plan" tone="primary">
      <AdminForm action={createMembership} submitLabel="Save and get payment link">
        <p className="text-sm leading-5 text-muted">
          Nobody is charged here. You get a Stripe link for the client, and the plan turns active once they agree to the monthly terms and pay. The link is texted to them when a phone number is on file.
        </p>
        <ClientFields emailRequired />
        <AdminFields>
          <AdminField
            label="Care plan"
            name="tier_id"
            span={3}
            required
            options={[choose, ...plans.map((plan) => ({ value: plan.id, label: `${plan.name} · ${formatDollars(plan.priceCents)}/mo` }))]}
          />
          <AdminField label="Notes" name="notes" rows={3} span={3} />
        </AdminFields>
      </AdminForm>
    </EditDrawer>
  );
}

export function InviteClientDrawer({ name = "", email = "", phone = "", trigger = "New client" }: { name?: string; email?: string; phone?: string; trigger?: string }) {
  return (
    <EditDrawer title="Client account" trigger={trigger} tone={trigger === "New client" ? "primary" : "quiet"}>
      <AdminForm action={inviteClient} submitLabel="Send account invite">
        <p className="text-sm leading-5 text-muted">
          The client gets a one-time link by email, and by text when a phone is on file. It opens a form where they choose a password and fill in their address and eligibility. After that they can sign in at {site.name} to see their visits and care plan.
        </p>
        <AdminFields>
          <AdminField label="Client name" name="client_name" defaultValue={name} span={3} />
          <AdminField label="Email" name="client_email" type="email" inputMode="email" defaultValue={email} span={3} required />
          <AdminField label="Phone" name="client_phone" type="tel" inputMode="tel" defaultValue={phone} span={3} />
        </AdminFields>
      </AdminForm>
    </EditDrawer>
  );
}

export function NewEventDrawer() {
  return (
    <EditDrawer title="New event" trigger="New event" tone="primary">
      <AdminForm action={createEventRequest} submitLabel="Save event">
        <p className="text-sm leading-5 text-muted">
          For an event a broker or planner books by phone. Nails are {formatDollars(nailRate.centsPerHour)} an hour per tech, and the tech count comes from the attendance and crowd. Chair massage is {formatDollars(massageRate.centsPerHour)} an hour. Add your barber price to the quote, then make the payment link on the next page.
        </p>
        <AdminFields>
          <AdminField label="Broker name" name="broker_name" span={3} required autoComplete="off" />
          <AdminField label="Broker email" name="email" type="email" inputMode="email" span={2} required />
          <AdminField label="Phone" name="phone" type="tel" inputMode="tel" required />
          <AdminField label="Client or event name" name="organization" span={3} required />
          <AdminField label="Date" name="event_date" type="date" width="narrow" required />
          <AdminField label="Start" name="start_time" type="time" width="narrow" required />
          <AdminField label="End" name="end_time" type="time" width="narrow" required />
          <AdminField label="Location" name="event_location" span={3} required />
          <AdminField label="Rough attendance" name="guest_count" type="number" inputMode="decimal" width="narrow" required />
          <AdminField label="Services" name="services" span={2} required options={[choose, ...eventServiceChoices.map((item) => ({ value: item.id, label: item.label }))]} />
          <AdminField label="Barber" name="barber_id" span={3} options={barbers.map((item) => ({ value: item.id, label: `${item.name} · ${item.skills.join(", ")}` }))} />
          <AdminField label="Crowd (for nails)" name="crowd" span={3} options={[choose, ...crowdMixes.map((item) => ({ value: item.id, label: item.label }))]} />
        </AdminFields>
        <AdminCheckRow>
          <AdminCheck name="massage" label="Chair massage (full spa day)" />
          <AdminCheck name="massage_table" label="Massage table" />
        </AdminCheckRow>
        <AdminFields>
          <AdminField label="Quote in dollars" name="quote" inputMode="decimal" width="narrow" />
          <AdminField label="Notes" name="notes" rows={3} span={3} />
        </AdminFields>
      </AdminForm>
    </EditDrawer>
  );
}
