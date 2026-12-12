import Link from "next/link";
import { BillingForm } from "./form";
import { Container, PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Care plan billing",
  "Cancel a Philly Fades Buzz Boxx care plan or update the card. Cancellation is online and stops the next monthly charge.",
  "/memberships/billing",
);

export default function MembershipBillingPage() {
  return (
    <>
      <PageHero eyebrow="Care plans" title="Cancel or update the card.">
        Use the email and phone on the care plan. Stripe opens the billing page, where you can cancel before the next monthly charge or replace the card.
      </PageHero>
      <section className="pb-16 md:pb-24">
        <Container className="max-w-xl">
          <BillingForm />
          <p className="mt-6 text-sm leading-6 text-muted">
            The <Link href="/memberships/terms" className="text-sun hover:underline">care plan terms</Link> explain the monthly price and what a cancellation does.
          </p>
        </Container>
      </section>
    </>
  );
}
