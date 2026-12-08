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
        For anyone who can’t get to a barbershop. Fill in the intake, sign, and Mike confirms a time.
      </PageHero>
      <section className="py-12">
        <Container>
          <div className="mx-auto max-w-3xl">
            <div className="form-surface rounded-2xl border border-white/15 p-6 md:p-10">
              <HouseCallForm configured={isIntakeConfigured()} />
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <Fact title="Price">
                A home visit starts at {site.houseCallFrom}. Distance and time of day can add to that, and Mike confirms the total before the visit.
              </Fact>
              <Fact title="Cancellation">{site.cancellation}</Fact>
              <nav className="panel rounded-2xl border border-white/10 p-6" aria-label="Other ways to book">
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
                  <a href={`mailto:${site.email}`} className="break-all text-sun hover:underline">
                    {site.email}
                  </a>
                  .
                </p>
              </nav>
            </div>
          </div>
        </Container>
      </section>
      <Container className="pb-16">
        <ComplianceNotice className="mx-auto max-w-3xl" />
      </Container>
    </>
  );
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel rounded-2xl border border-white/10 p-6">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{children}</p>
    </section>
  );
}
