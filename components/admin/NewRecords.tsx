import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminField, AdminFields } from "@/components/admin/fields";
import { addressTypes, qualifyingReasons } from "@/content/compliance";
import { formatDollars } from "@/content/pricing";
import { site } from "@/content/site";
import { createBooking, createMembership, inviteClient } from "@/lib/admin/actions";
import type { PublicPlan } from "@/lib/cms";

const choose = { value: "", label: "Choose" };

function ClientFields({ emailRequired = false }: { emailRequired?: boolean }) {
  return (
    <AdminFields>
      <AdminField label="Client name" name="client_name" span={3} required autoComplete="off" />
      <AdminField label="Phone" name="client_phone" type="tel" inputMode="tel" span={emailRequired ? 3 : undefined} />
      <AdminField label={emailRequired ? "Email" : "Email (or phone)"} name="client_email" type="email" inputMode="email" span={emailRequired ? 3 : 2} required={emailRequired} />
      <AdminField label="Street address" name="address_line1" span={3} required />
      <AdminField label="Apt, unit or room" name="address_line2" span={3} />
      <AdminField label="City" name="city" defaultValue="Philadelphia" required />
      <AdminField label="State" name="state" defaultValue="PA" width="narrow" required />
      <AdminField label="ZIP" name="zip" inputMode="text" width="narrow" required />
      <AdminField label="County" name="service_county" options={[choose, ...site.counties.map((county) => ({ value: county, label: county }))]} span={3} required />
      <AdminField label="Why they need a home visit" name="qualifying_reason" options={[choose, ...qualifyingReasons.map((item) => ({ value: item.id, label: item.label }))]} span={3} required />
      <AdminField label="Kind of address" name="service_address_type" options={[choose, ...addressTypes.map((item) => ({ value: item.id, label: item.label }))]} span={3} required />
    </AdminFields>
  );
}

export function NewBookingDrawer() {
  return (
    <EditDrawer title="New home visit" trigger="New booking" tone="primary">
      <AdminForm action={createBooking} submitLabel="Add to calendar">
        <p className="text-sm leading-5 text-[#6b645c]">
          For a new or returning client. The visit goes on the calendar as scheduled, and the client gets the usual text and email.
        </p>
        <ClientFields />
        <AdminFields>
          <AdminField label="Date" name="visit_date" type="date" width="narrow" required />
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
        <p className="text-sm leading-5 text-[#6b645c]">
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
        <p className="text-sm leading-5 text-[#6b645c]">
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
