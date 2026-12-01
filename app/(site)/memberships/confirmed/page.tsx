import Link from "next/link";
import { connection } from "next/server";
import { Container, PageHero } from "@/components/ui";

export const metadata = {
  title: "Membership payment",
  robots: { index: false, follow: false },
};

export default async function MembershipConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const returned = Boolean(params.session_id);
  return (
    <>
      <PageHero eyebrow="Memberships" title={returned ? "Stripe has the payment." : "The payment page closed."}>
        {returned
          ? "The membership updates when Stripe confirms the charge. Mike still confirms the visit time. This page does not start the plan by itself."
          : "No charge was confirmed on this page. You can return to the membership request or open billing if a plan is already paid."}
      </PageHero>
      <section className="py-16">
        <Container className="max-w-3xl space-y-4 text-base leading-7 text-muted">
          <p>
            <Link href="/memberships/billing" className="text-sun hover:underline">Cancel or update the card</Link>
          </p>
          <p>
            <Link href="/memberships/terms" className="text-sun hover:underline">Read the membership terms</Link>
          </p>
        </Container>
      </section>
    </>
  );
}
