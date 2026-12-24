import Link from "next/link";
import { Container, PageHero, Prose } from "@/components/ui";
import { site } from "@/content/site";
import { planTerms } from "@/lib/billing";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Care plan terms",
  "Monthly price, renewal, and cancellation terms for Philly Fades Buzz Boxx home-visit care plans.",
  "/memberships/terms",
);

export default function MembershipTermsPage() {
  const plans = planTerms();
  return (
    <>
      <PageHero eyebrow="Care plans" title="The monthly plan, in plain words.">
        This is the care plan agreement for {site.dba}. You accept it before Stripe bills the plan.
      </PageHero>
      <section className="pb-16 md:pb-24">
        <Container>
          <Prose>
          {plans.map((plan) => (
            <p key={plan.name}>
              <strong className="text-white">{plan.name}.</strong> {plan.terms}
            </p>
          ))}
          <p>
            Cancel on the <Link href="/memberships/billing" className="text-sun hover:underline">billing page</Link> with the email and phone on the care plan. That is an online step, the same kind of step as signing up. Cancellation stops the next monthly charge. The current paid month stays paid.
          </p>
          <p>{site.cancellation} That visit rule is separate from cancelling the monthly plan.</p>
          <p>
            Mike confirms each visit time. The plan does not guarantee a particular hour. If the first visit cannot be scheduled, cancel on the billing page and ask Mike for that month back.
          </p>
          <p>
            <Link href="/memberships/request" className="inline-flex min-h-11 items-center text-sun hover:underline">Request a care plan</Link>
          </p>
          </Prose>
        </Container>
      </section>
    </>
  );
}
