import Link from "next/link";
import { Suspense } from "react";
import { Container, PageHero } from "@/components/ui";

export const metadata = {
  title: "Membership payment",
  robots: { index: false, follow: false },
};

export default function MembershipConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <ConfirmedBody
          title="Checking the payment page."
          body="The membership updates when Stripe confirms the charge. Mike still confirms the visit time. This page does not start the plan by itself."
        />
      }
    >
      <Confirmed searchParams={searchParams} />
    </Suspense>
  );
}

async function Confirmed({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const params = await searchParams;
  const returned = Boolean(params.session_id);
  return (
    <ConfirmedBody
      title={returned ? "Stripe has the payment." : "The payment page closed."}
      body={
        returned
          ? "The membership updates when Stripe confirms the charge. Mike still confirms the visit time. This page does not start the plan by itself."
          : "No charge was confirmed on this page. You can return to the membership request or open billing if a plan is already paid."
      }
    />
  );
}

function ConfirmedBody({ title, body }: { title: string; body: string }) {
  return (
    <>
      <PageHero eyebrow="Memberships" title={title}>
        {body}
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
