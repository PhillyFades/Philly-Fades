import Link from "next/link";
import { Button, ComplianceNotice, Container, CtaBand, Faq, PageHero, RuledList, Section, SectionHeader, NewTabNote } from "@/components/ui";
import { qualifyingReasons, sanitationNote, servedGroups } from "@/content/compliance";
import { site } from "@/content/site";
import { formatDollars } from "@/content/pricing";
import { getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Who we serve: homebound and medically necessary barber visits",
  "Out-of-shop barber visits for homebound seniors, post-op and medical recovery, sensory-safe clients, and residents of hospitals, assisted living, and rehab centers in Philadelphia, Montgomery, and Chester Counties.",
  "/services",
);

const faq = [
  {
    q: "Who can book a visit for someone else?",
    a: (
      <>
        A family member, caregiver, case manager, social worker, nurse or VA coordinator can fill in the intake. There is a box to say you are booking for someone, and space to name the organization if it pays by invoice or voucher.{" "}
        <Link href="/book">Start the intake</Link>.
      </>
    ),
  },
  {
    q: "What does Mike bring, and what does he need?",
    a: sanitationNote,
  },
  {
    q: "Where do visits happen?",
    a: `Private homes, hospital rooms, assisted living facilities and rehab centers across ${site.serviceArea}.`,
  },
  {
    q: "What if the person can travel?",
    a: (
      <>
        Then the shop is the right place. Book a chair at {site.dispatchShop}, a wheelchair-accessible shop on North Broad Street:{" "}
        <a href={site.inShopUrl} target="_blank" rel="noreferrer" className="text-sun hover:underline">
          {site.inShopLabel}
          <NewTabNote />
        </a>
        .
      </>
    ),
  },
];

export default async function ServicesPage() {
  const { plans } = await getPublicCatalog();
  const fromCents = plans.length ? Math.min(...plans.map((plan) => plan.priceCents)) : 0;
  return (
    <>
      <PageHero
        eyebrow="Who we serve"
        title="For people who can’t get to the shop."
        actions={
          <>
            <Button href="/book">Book a visit</Button>
            <Button href={site.phoneHref} variant="ghost">
              Call {site.phone}
            </Button>
          </>
        }
      >
        {site.name} brings a licensed barber to a residence or care facility when illness, disability, injury, sensory needs, or mobility limits make a barbershop visit impossible.
      </PageHero>

      <Section ruled>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeader eyebrow="Individual home visits" title="Who a home visit is for." className="lg:sticky lg:top-28" />
          <RuledList items={servedGroups} />
        </div>
      </Section>

      <Section ruled>
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeader eyebrow="Qualifying reasons" title="The intake asks for one qualifying reason.">Tap the one that fits to start the intake with it filled in.</SectionHeader>
            <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {qualifyingReasons.map((reason) => (
                <li key={reason.id}>
                  <Link href={`/book?reason=${reason.id}`} className="flex min-h-11 items-center justify-between gap-4 py-3 text-base text-white hover:text-sun">
                    {reason.label}
                    <span aria-hidden="true" className="text-sun">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <SectionHeader eyebrow="Pricing" title="What it costs.">
              <p>
                A home visit starts at {site.houseCallFrom}. Distance and time of day can add to it, and Mike confirms the total before the visit. Eligible clients who need regular visits can choose a{" "}
                <Link href="/memberships" className="text-sun hover:underline">
                  monthly care plan
                </Link>
                {fromCents ? `, from ${formatDollars(fromCents)} a month with unused cuts carried over` : ""}.
              </p>
              <p className="mt-4 text-base text-muted">{site.cancellation}</p>
            </SectionHeader>
            <p className="mt-8 text-base leading-7 text-soft">
              Facilities, agencies, schools and foundations arranging visits for several people use{" "}
              <Link href="/programs" className="text-sun hover:underline">
                Community &amp; Institutional Partnerships
              </Link>
              .
            </p>
          </div>
        </div>
      </Section>

      <Section ruled>
        <SectionHeader eyebrow="Questions" title="What families and caregivers ask." className="mb-8" />
        <Faq items={faq} />
      </Section>

      <CtaBand />
      <Container className="pb-16">
        <ComplianceNotice />
      </Container>
    </>
  );
}
