import Link from "next/link";
import { BillingForm } from "./form";
import { Container, PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Membership billing",
  "Cancel a Philly Fades Buzz Boxx membership or update the card. Cancellation is online and stops the next monthly charge.",
  "/memberships/billing",
  false,
);

export default function MembershipBillingPage() {
  return (
    <>
      <PageHero eyebrow="Memberships" title="Cancel or update the card.">
        Use the email and phone on the membership. Stripe opens the billing page, where you can cancel before the next monthly charge or replace the card.
      </PageHero>
      <section className="py-16">
        <Container className="max-w-xl">
          <BillingForm />
          <p className="mt-6 text-sm leading-6 text-muted">
            The <Link href="/memberships/terms" className="text-sun hover:underline">membership terms</Link> explain the monthly price and what a cancellation does.
          </p>
        </Container>
      </section>
    </>
  );
}
