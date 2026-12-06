import Link from "next/link";
import { HouseCallForm } from "@/components/PublicForms";
import { ComplianceNotice, Container, DispatchNote, Gold, PageHero } from "@/components/ui";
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
          <aside className="space-y-5">
            <DispatchNote />
            <div className="rounded-2xl border border-white/10 bg-card p-6">
              <h2 className="font-display text-2xl leading-none">Price</h2>
              <p className="mt-3 text-base leading-7 text-muted">
                A single house call starts at {site.houseCallFrom}. Distance and time of day can add to that. Mike confirms the full price before the visit.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-card p-6">
              <h2 className="font-display text-2xl leading-none">Cancellation</h2>
              <p className="mt-3 text-base leading-7 text-muted">{site.cancellation}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-card p-6">
              <h2 className="font-display text-2xl leading-none">What we store</h2>
              <p className="mt-3 text-base leading-7 text-muted">
                Name, service address and address type, the qualifying reason, the certification time, the visit date, and the optional veteran and disability answers. Together they form the dispatch log kept for State Board inspection. It is not a diagnosis, and this site never publishes it.{" "}
                <Link href="/privacy" className="text-sun hover:underline">
                  Privacy policy
                </Link>
              </p>
            </div>
            <nav className="rounded-2xl border border-white/10 bg-card p-6 text-sm leading-6" aria-label="Other ways to book">
              <p className="font-medium text-white">Other ways to book</p>
              <p className="mt-2 text-muted">
                This form brings Mike to your address. To sit in a chair at the shop instead, book {site.dispatchShop} on its own booking page.
              </p>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link href="/memberships/request" className="text-sun hover:underline">
                    Monthly membership
                  </Link>
                </li>
                <li>
                  <Link href="/request" className="text-sun hover:underline">
                    Event or program visit
                  </Link>
                </li>
                <li>
                  <a href={site.inShopUrl} className="text-sun hover:underline" target="_blank" rel="noreferrer">
                    In-shop chair at {site.dispatchShop}
                  </a>
                </li>
              </ul>
              <p className="mt-4 text-muted">
                {site.dispatchAddress}. Call or text{" "}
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
