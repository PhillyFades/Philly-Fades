import Link from "next/link";
import type { ReactNode } from "react";
import { HouseCallForm } from "@/components/PublicForms";
import { ComplianceNotice, Container, Gold, PageHero } from "@/components/ui";
import { site } from "@/content/site";
import { isIntakeConfigured } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Homebound barber visit intake",
  "Eligibility intake for homebound and medically necessary barber visits in Philadelphia, Montgomery, and Chester Counties.",
  "/book",
);

export default function BookPage() {
  return (
    <>
      <PageHero eyebrow="Homebound dispatch intake" title={<>Eligibility first, <Gold>then</Gold> the calendar.</>}>
        This form is for a person who cannot get to a barbershop. The client or a caregiver, case manager, nurse, or VA coordinator completes the intake and signs the certification before a time can be confirmed. School, community, and sponsored days go through partnerships instead.
      </PageHero>
      <Container className="pt-12">
        <ComplianceNotice />
      </Container>
      <section className="py-12">
        <Container className="grid gap-8 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-2xl border border-white/10 bg-card p-6 md:p-10">
            <HouseCallForm configured={isIntakeConfigured()} />
          </div>
          <aside className="panel h-fit divide-y divide-white/10 rounded-2xl border border-white/10 lg:sticky lg:top-24">
            <Fact title="Price">
              A home visit starts at {site.houseCallFrom}. Distance and time of day can add to that, and Mike confirms the total before the visit.
            </Fact>
            <Fact title="Cancellation">{site.cancellation}</Fact>
            <Fact title="Dispatch log">
              The intake answers, the certification time, and the visit are stored as a dispatch record kept for State Board inspection. It is not a diagnosis, and it is never published.{" "}
              <Link href="/privacy" className="text-sun hover:underline">
                Privacy policy
              </Link>
            </Fact>
            <nav className="p-6" aria-label="Other ways to book">
              <h2 className="text-sm font-semibold text-white">Not the right form?</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/memberships" className="text-sun hover:underline">
                    Recurring care plan for an eligible client
                  </Link>
                </li>
                <li>
                  <Link href="/request" className="text-sun hover:underline">
                    Partnership or institutional visit
                  </Link>
                </li>
                <li>
                  <a href={site.inShopUrl} className="text-sun hover:underline" target="_blank" rel="noreferrer">
                    Can travel? Book a chair at {site.dispatchShop}
                  </a>
                </li>
              </ul>
              <p className="mt-4 text-sm leading-6 text-muted">
                Questions: call or text{" "}
                <a href={site.phoneHref} className="text-sun hover:underline">
                  {site.phone}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${site.email}`} className="text-sun hover:underline">
                  {site.email}
                </a>
                .
              </p>
            </nav>
          </aside>
        </Container>
      </section>
    </>
  );
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="p-6">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{children}</p>
    </section>
  );
}
