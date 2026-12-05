import Link from "next/link";
import { HouseCallForm } from "@/components/PublicForms";
import { Container, DispatchNote, Gold, PageHero } from "@/components/ui";
import { site } from "@/content/site";
import { isIntakeConfigured } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Request a house call",
  "Request an out-of-shop house call with Mike Webb Jr. for someone who is homebound, ill, or unable to travel to a shop in Philadelphia, Montgomery, or Chester County. The visit is sent from Barbers on Broad.",
  "/book",
);

export default function BookPage() {
  return (
    <>
      <PageHero eyebrow="House calls" title={<>Request a <Gold>house call</Gold>.</>}>
        For someone who is homebound, ill, or unable to travel to a shop. This is an out-of-shop barber visit from Barbers on Broad, the licensed shop this work is sent from. Case managers, nurses, VA coordinators, and family caregivers can request it for that person and pay by invoice or voucher. For a monthly plan, use memberships. For a community day or event, use the event form. For an appointment inside the barbershop, book with Barbers on Broad.
      </PageHero>
      <section className="py-16">
        <Container className="grid gap-8 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-2xl border border-white/10 bg-card p-6 md:p-10">
            <HouseCallForm configured={isIntakeConfigured()} />
          </div>
          <aside className="space-y-5">
            <DispatchNote />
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
                    Appointment at {site.dispatchShop}
                  </a>
                </li>
              </ul>
              <p className="mt-4 text-muted">
                {site.dispatchAddress}. Message{" "}
                <a href={site.instagramUrl} className="text-sun hover:underline">
                  {site.instagramHandle}
                </a>{" "}
                until a business phone and email are listed.
              </p>
            </nav>
          </aside>
        </Container>
      </section>
    </>
  );
}
