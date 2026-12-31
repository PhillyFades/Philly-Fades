import Link from "next/link";
import { MembershipGrid } from "@/components/Offers";
import { ComplianceNotice, Container, CtaBand, Faq, PageHero, Section, SectionHeader, Steps } from "@/components/ui";
import { formatDollars } from "@/content/pricing";
import { site } from "@/content/site";
import { getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Recurring care plans for eligible homebound clients",
  "Monthly recurring barber visits for clients who cannot travel to a shop, in Philadelphia, Montgomery, and Chester Counties. Every plan goes through the same eligibility intake.",
  "/memberships",
);

const steps = [
  {
    title: "Choose a plan and the first visit",
    body: "Fill in the same eligibility intake as a single visit, pick a plan and a first date, and sign the certification.",
  },
  {
    title: "Accept the terms and pay monthly",
    body: "Stripe bills the plan each month at the price shown. This site never sees the card number.",
  },
  {
    title: "Mike confirms each visit",
    body: "He sets each time with you. Cuts you do not use in a month carry over to the next.",
  },
];

const faq = [
  {
    q: "How do I cancel?",
    a: (
      <>
        Online, on the <Link href="/memberships/billing">billing page</Link>, with the email and phone on the plan. Cancelling stops the next monthly charge, and the month you already paid for stays paid.
      </>
    ),
  },
  {
    q: "What happens to cuts I do not use?",
    a: "They carry over to the next month. Your account shows how many visits you have used and have left this month, carried-over cuts included.",
  },
  {
    q: "Who can have a care plan?",
    a: "Only clients who cannot travel to a barbershop. Every plan goes through the same eligibility intake and certification as a single home visit.",
  },
  {
    q: "What if a visit needs to move?",
    a: `${site.cancellation} That rule is separate from cancelling the monthly plan.`,
  },
];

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
      <PageHero eyebrow="Care plans" title="Regular visits for eligible clients.">
        For clients who qualify for out-of-shop service and need a barber on a regular schedule. Each plan renews monthly at the price shown until you cancel online, and unused cuts carry over.
      </PageHero>
      <section className="pb-16 md:pb-28">
        <Container>
          <h2 className="sr-only">Care plans</h2>
          <MembershipGrid plans={plans} />
          <p className="mt-8 flex flex-wrap gap-x-5 text-sm leading-6">
            <Link href="/memberships/terms" className="inline-flex min-h-11 items-center text-sun hover:underline">
              Care plan terms
            </Link>
            <Link href="/memberships/billing" className="inline-flex min-h-11 items-center text-sun hover:underline">
              Cancel or update a card
            </Link>
            <Link href="/account" className="inline-flex min-h-11 items-center text-sun hover:underline">
              See visits left in your account
            </Link>
          </p>
        </Container>
      </section>
      <Section ruled>
        <SectionHeader eyebrow="How a care plan works" title="Set it up once, then Mike keeps the schedule." className="mb-10" />
        <Steps items={steps} />
      </Section>
      <Section ruled>
        <SectionHeader eyebrow="Questions" title="Billing and visits." className="mb-8" />
        <Faq items={faq} />
      </Section>
      <CtaBand
        bookHref="/memberships/request"
        bookLabel="Request a care plan"
        lede={`Start the care plan intake, or call and Mike will help you pick a plan.${plans.length ? ` Plans start at ${formatDollars(Math.min(...plans.map((plan) => plan.priceMonthlyCents)))} a month.` : ""}`}
      />
      <Container className="pb-16">
        <ComplianceNotice />
      </Container>
    </>
  );
}
