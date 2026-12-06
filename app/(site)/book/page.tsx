import Link from "next/link";
import { HouseCallForm } from "@/components/PublicForms";
import { Container, DispatchNote, Gold, PageHero } from "@/components/ui";
import { site } from "@/content/site";
import { isIntakeConfigured } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Book a house call haircut",
  "Request a mobile barber house call with Mike Webb Jr. in Philadelphia, Montgomery, or Chester County. Tell us who the cut is for and where to come.",
  "/book",
);

export default function BookPage() {
  return (
    <>
      <PageHero eyebrow="House calls" title={<>Request the chair at <Gold>your</Gold> address.</>}>
        A house call is for someone who is homebound, ill, or unable to get to a shop. Case managers, nurses, VA coordinators, and family caregivers can book for that person and pay by invoice or voucher. For a monthly plan use memberships. For a van day use the event form. For a chair inside the shop, book Barbers on Broad.
      </PageHero>
      <section className="py-16">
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
                Name, date and time, service address, the plan, who the cut is for, and the optional veteran and disability answers. It is not a diagnosis, and this site never publishes it.{" "}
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
