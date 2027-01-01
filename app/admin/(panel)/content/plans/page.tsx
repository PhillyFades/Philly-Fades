import Link from "next/link";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminCheck, AdminCheckRow, AdminField, AdminFields, Badge, PageHeading, RecordCard, RecordGrid } from "@/components/admin/fields";
import { Warning } from "@/components/admin/ui";
import { formatDollars } from "@/content/pricing";
import { site } from "@/content/site";
import { adminPath } from "@/lib/admin/path";
import { deletePlan, saveHouseCallFee, savePlan } from "@/lib/admin/actions";
import { loadMemberships, loadPlans, loadSettings, type PlanRow } from "@/lib/admin/data";

export default function PlansPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading plans…</p>}>
      <Plans />
    </Suspense>
  );
}

async function Plans() {
  const [{ rows, warning }, settings, members] = await Promise.all([loadPlans(), loadSettings(), loadMemberships()]);
  // People still on each plan (anything not cancelled), so Mike sees who a price change or delete touches.
  const onPlan = (id: string) => members.rows.filter((row) => row.tier_id === id && row.status !== "cancelled").length;
  const fee = settings.row.house_call_fee_cents;
  return (
    <>
      <PageHeading
        title="Prices"
        lede="Care plans and the single home-visit price, as the public site shows them. Leave a Stripe price ID blank until that checkout is set up."
        action={
          <EditDrawer title="New plan" trigger="+ New plan" tone="primary">
            <PlanForm />
          </EditDrawer>
        }
      />
      <Warning message={warning || settings.warning} />
      <RecordGrid>
        <RecordCard>
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-xl leading-none">Single home visit</h2>
            <EditDrawer title="Home-visit fee">
              <AdminForm action={saveHouseCallFee}>
                <AdminFields>
                  <AdminField label="Fee in dollars" name="house_call_fee" width="narrow" inputMode="decimal" defaultValue={fee == null ? "" : fee / 100} placeholder="Blank to confirm later" />
                  <AdminField label="Stripe price ID" name="stripe_house_call_price_id" defaultValue={settings.row.stripe_house_call_price_id} placeholder="Later" span={2} />
                </AdminFields>
              </AdminForm>
            </EditDrawer>
          </div>
          {/* Laid out like the plan cards, in the words the public site uses for the same price. */}
          <p className="mt-2 text-sm text-white">
            {!fee ? `From ${site.houseCallFrom}` : formatDollars(fee)} <span className="text-muted">/ visit</span>
          </p>
          <p className="mt-1 text-sm leading-5 text-muted">
            {!fee
              ? `The site says "Home visits start at ${site.houseCallFrom}." You confirm each total before the visit.`
              : "New single visits are booked at this price."}
          </p>
        </RecordCard>
        {rows.map((plan) => (
          <PlanCard key={plan.id} plan={plan} place={rows.filter((row) => row.active).indexOf(plan) + 1} people={onPlan(plan.id)} />
        ))}
      </RecordGrid>
    </>
  );
}

function PlanCard({ plan, place, people }: { plan: PlanRow; place: number; people: number }) {
  const onIt = `${people} ${people === 1 ? "person is" : "people are"} on this plan.`;
  return (
    <RecordCard>
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display text-xl leading-none">{plan.name}</h2>
        <EditDrawer title={`Edit ${plan.name}`}>
          <PlanForm plan={plan} />
          <div className="mt-6 border-t border-line pt-4">
            <AdminForm action={deletePlan} confirmText={`Delete ${plan.name}?${people ? ` ${onIt}` : ""}`} submitLabel="Delete plan" tone="danger" compact>
              <input type="hidden" name="id" value={plan.id} />
            </AdminForm>
          </div>
        </EditDrawer>
      </div>
      <p className="mt-2 text-sm text-white">
        {formatDollars(plan.price_cents)} <span className="text-muted">/ {plan.cadence}</span>
      </p>
      <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted">{plan.cuts || plan.summary}</p>
      {people ? (
        <Link href={adminPath(`/memberships?plan=${plan.id}`)} className="mt-1 inline-flex min-h-9 items-center text-sm text-white underline decoration-white/30 underline-offset-4 hover:decoration-sun">
          {onIt}
        </Link>
      ) : (
        <p className="mt-1 text-sm text-white">Nobody on this plan yet.</p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Badge tone={plan.active ? "sun" : "muted"}>{plan.active ? "Active" : "Inactive"}</Badge>
        {plan.featured ? <Badge>Featured</Badge> : null}
        <Badge tone="muted">{plan.active ? `Shown #${place} on the site` : `Order ${plan.sort_order}`}</Badge>
      </div>
    </RecordCard>
  );
}

function PlanForm({ plan }: { plan?: PlanRow }) {
  return (
    <AdminForm action={savePlan}>
      {plan ? <input type="hidden" name="id" value={plan.id} /> : null}
      <AdminFields>
        {plan ? null : <AdminField label="Id" name="id" width="narrow" placeholder="the-new-plan" required />}
        <AdminField label="Name" name="name" defaultValue={plan?.name} required span={plan ? 2 : 1} />
        <AdminField label="Price" name="price" width="narrow" inputMode="decimal" defaultValue={plan ? plan.price_cents / 100 : ""} required />
        <AdminField label="Cadence" name="cadence" width="narrow" defaultValue={plan?.cadence || "monthly"} />
        <AdminField label="Order (lowest first)" name="sort_order" width="narrow" inputMode="numeric" defaultValue={plan?.sort_order ?? 0} />
        <AdminField label="What it includes" name="cuts" defaultValue={plan?.cuts} span={3} />
        <AdminField label="Summary" name="summary" defaultValue={plan?.summary} rows={2} span={3} />
        <AdminField label="Features, one per line" name="features" defaultValue={plan?.features.join("\n")} rows={4} span={3} />
        <AdminField label="Stripe price ID" name="stripe_price_id" defaultValue={plan?.stripe_price_id} placeholder="Later" span={2} />
      </AdminFields>
      <AdminCheckRow>
        <AdminCheck name="active" label="Active" defaultChecked={plan?.active ?? true} />
        <AdminCheck name="featured" label="Featured" defaultChecked={plan?.featured ?? false} />
      </AdminCheckRow>
    </AdminForm>
  );
}
