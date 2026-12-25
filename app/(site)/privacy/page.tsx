import Link from "next/link";
import { Container, PageHero, Prose } from "@/components/ui";
import { site } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Privacy",
  "What Philly Fades Buzz Boxx stores when you complete the homebound intake, a care plan, or a partnership inquiry, and how to ask about it.",
  "/privacy",
);

export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Privacy" title="What a request stores.">
        This page describes the booking site. It is not a law-firm policy. A request is used to plan a visit and to dispatch it from {site.dispatchShop}.
      </PageHero>
      <section className="pb-16 md:pb-24">
        <Container>
          <Prose>
          <p>
            The intake, care plan, and partnership forms store the name, phone, email, address, date, plan, and notes you type. The intake also stores the qualifying reason, the service address type, and the time the certification was given, as the dispatch log kept for State Board inspection. Home-visit and care plan forms also ask two optional questions: whether the person receiving the cut is a veteran, and whether they have a disability. Those answers can be left blank or marked “prefer not to say.” They are not a diagnosis, and this site does not publish them.
          </p>
          <p>
            The host shop is {site.dispatchShop}, {site.dispatchAddress}. In-shop chairs are booked on that shop’s own site. A care plan is billed monthly by Stripe after you accept the terms. This site does not store the card number. Invoice, voucher, and single home-visit requests are not charged here. Mike confirms the visit time. You can cancel a paid care plan on the{" "}
            <Link href="/memberships/billing" className="text-sun hover:underline">
              billing page
            </Link>
            .
          </p>
          <p>
            To ask about a request or your data, call{" "}
            <a href={site.phoneHref} className="text-sun hover:underline">
              {site.phone}
            </a>{" "}
            or email{" "}
            <a href={`mailto:${site.email}`} className="text-sun hover:underline">
              {site.email}
            </a>
            .
          </p>
          <p>
            <Link href="/book" className="inline-flex min-h-11 items-center text-sun hover:underline">
              Back to booking
            </Link>
          </p>
          </Prose>
        </Container>
      </section>
    </>
  );
}
