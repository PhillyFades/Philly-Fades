import Link from "next/link";
import { Suspense } from "react";
import { Container, PageHero, Prose } from "@/components/ui";

export const metadata = {
  title: "Care plan payment",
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
          body="The care plan updates when Stripe confirms the charge. Mike still confirms the visit time. This page does not start the plan by itself."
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
          ? "The care plan updates when Stripe confirms the charge. Mike still confirms the visit time. This page does not start the plan by itself."
          : "No charge was confirmed on this page. You can return to the care plan request or open billing if a plan is already paid."
      }
    />
  );
}

function ConfirmedBody({ title, body }: { title: string; body: string }) {
  return (
    <>
      <PageHero eyebrow="Care plans" title={title}>
        {body}
      </PageHero>
      <section className="pb-16 md:pb-24">
        <Container>
          <Prose>
          <p>
            <Link href="/memberships/billing" className="text-sun hover:underline">Cancel or update the card</Link>
          </p>
          <p>
            <Link href="/memberships/terms" className="text-sun hover:underline">Read the care plan terms</Link>
          </p>
          </Prose>
        </Container>
      </section>
    </>
  );
}
