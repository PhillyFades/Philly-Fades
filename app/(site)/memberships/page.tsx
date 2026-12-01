import { MembershipGrid } from "@/components/Offers";
import { Container, Gold, PageHero } from "@/components/ui";
import { site } from "@/content/site";
import { getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "House-call haircut memberships",
  "Monthly traveling haircut memberships from Mike Webb Jr. Recurring house calls across Philadelphia, Montgomery, and Chester Counties, with priority scheduling and household add-ons.",
  "/memberships",
);

export default async function MembershipsPage() {
  const catalog = await getPublicCatalog();
  const plans = catalog.plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    priceMonthlyCents: plan.priceCents,
    cuts: plan.cuts,
    summary: plan.summary,
    perks: plan.features,
    featured: plan.featured,
  }));
  return (
    <>
      <PageHero eyebrow="Memberships" title={<>A standing <Gold>house call</Gold>, billed monthly.</>}>
        Three plans for someone who cannot get to a shop and wants Mike on a rhythm. These are the current monthly rates. Sending the form requests the plan. Mike confirms the first visit before anyone is charged.
      </PageHero>
      <section className="py-16">
        <Container>
          <MembershipGrid plans={plans} />
          <p className="mt-8 max-w-3xl text-sm leading-6 text-muted">{site.cancellation}</p>
        </Container>
      </section>
    </>
  );
}
