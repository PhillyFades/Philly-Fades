import { BookingForm, MembershipForm, RequestForm, type BookingDefaults } from "@/components/forms";
import { getPublicCatalog } from "@/lib/cms";

export async function HouseCallForm({ configured, defaults }: { configured: boolean; defaults?: BookingDefaults }) {
  const catalog = await getPublicCatalog();
  return (
    <BookingForm
      configured={configured}
      plans={catalog.feeChoices}
      blocks={catalog.blocks}
      membershipIds={catalog.plans.map((plan) => plan.id)}
      defaults={defaults}
    />
  );
}

export async function MembershipIntake({ configured }: { configured: boolean }) {
  const catalog = await getPublicCatalog();
  return (
    <MembershipForm
      configured={configured}
      plans={catalog.plans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        priceCents: plan.priceCents,
        cadence: plan.cadence,
        cuts: plan.cuts,
        summary: plan.summary,
      }))}
      blocks={catalog.blocks}
    />
  );
}

export async function VisitRequestForm({ configured }: { configured: boolean }) {
  const catalog = await getPublicCatalog();
  return <RequestForm configured={configured} blocks={catalog.blocks} />;
}
