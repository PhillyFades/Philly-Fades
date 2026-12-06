import Link from "next/link";
import { Button, ComplianceNotice, Container, Gold, PageHero, Section } from "@/components/ui";
import { qualifyingReasons, servedGroups } from "@/content/compliance";
import { site } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Who we serve: homebound and medically necessary barber visits",
  "Out-of-shop barber visits for homebound seniors, post-op and medical recovery, sensory-safe clients, and residents of hospitals, assisted living, and rehab centers in Philadelphia, Montgomery, and Chester Counties.",
  "/services",
);

export default function ServicesPage() {
  return (
    <>
      <PageHero eyebrow="Who we serve" title={<>For people who <Gold>can’t</Gold> get to the shop.</>}>
        {site.name} brings a licensed barber to a residence or care facility when illness, disability, injury, sensory needs, or mobility limits make a barbershop visit impossible.
      </PageHero>
      <Container className="pt-12">
        <ComplianceNotice />
      </Container>

      <Section className="!pt-16">
        <h2 className="font-display text-[clamp(2rem,4.5vw,3.2rem)] leading-[0.95]">Individual homebound visits</h2>
        <dl className="mt-10 divide-y divide-white/10 border-y border-white/10">
          {servedGroups.map((group) => (
            <div key={group.title} className="grid gap-2 py-6 md:grid-cols-[18rem_1fr] md:gap-10">
              <dt className="font-display text-2xl leading-tight">{group.title}</dt>
              <dd className="text-base leading-7 text-muted">{group.body}</dd>
            </div>
          ))}
          <div className="grid gap-2 py-6 md:grid-cols-[18rem_1fr] md:gap-10">
            <dt className="font-display text-2xl leading-tight">Institutional partners</dt>
            <dd className="text-base leading-7 text-muted">
              Facilities, agencies, schools, and foundations arrange visits under an organizational agreement.{" "}
              <Link href="/programs" className="text-sun hover:underline">
                Community &amp; Institutional Partnerships
              </Link>
            </dd>
          </div>
        </dl>
      </Section>

      <Section className="!pt-0">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl leading-tight">The intake asks for one qualifying reason</h2>
            <ul className="mt-6 space-y-3 text-base leading-7 text-white/85">
              {qualifyingReasons.map((reason) => (
                <li key={reason.id} className="border-l-2 border-gold/70 pl-4">
                  {reason.label}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-3xl leading-tight">Pricing</h2>
            <p className="mt-6 text-base leading-7 text-muted">
              A home visit starts at {site.houseCallFrom}. Distance and time of day can add to it, and Mike confirms the total before the visit. Eligible clients who need regular visits can ask about a{" "}
              <Link href="/memberships" className="text-sun hover:underline">
                recurring care plan
              </Link>
              .
            </p>
            <p className="mt-4 text-base leading-7 text-muted">{site.cancellation}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/book">Start the intake</Button>
              <Button href={site.phoneHref} variant="ghost">
                Call {site.phone}
              </Button>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
