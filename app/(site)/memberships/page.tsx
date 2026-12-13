import Link from "next/link";
import { MembershipGrid } from "@/components/Offers";
import { ComplianceNotice, Container, Gold, PageHero } from "@/components/ui";
import { site } from "@/content/site";
import { getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Recurring care plans for eligible homebound clients",
  "Monthly recurring barber visits for clients who cannot travel to a shop, in Philadelphia, Montgomery, and Chester Counties. Every plan goes through the same eligibility intake.",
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
      <PageHero eyebrow="Recurring care plans" title={<>Regular visits for <Gold>eligible</Gold> clients.</>}>
        For clients who qualify for out-of-shop service and need a barber on a regular schedule. Every plan goes through the same eligibility intake and certification as a single visit. Each plan renews monthly at the price shown until you cancel online, and unused cuts carry over.
      </PageHero>
      <section className="py-16">
        <Container>
          <h2 className="sr-only">Care plans</h2>
          <MembershipGrid plans={plans} />
          <p className="mt-8 max-w-3xl text-sm leading-6 text-muted">{site.cancellation}</p>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
            <Link href="/memberships/terms" className="text-sun hover:underline">Care plan terms</Link>
            {" · "}
            <Link href="/memberships/billing" className="text-sun hover:underline">Cancel or update a card</Link>
          </p>
          <ComplianceNotice className="mt-12" />
        </Container>
      </section>
    </>
  );
}
