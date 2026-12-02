import { MembershipIntake } from "@/components/PublicForms";
import { Container, Gold, PageHero } from "@/components/ui";
import { isIntakeConfigured } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Request a membership",
  "Request a Philly Fades Buzz Boxx membership. Cuts happen in the home. Choose The Lineup, The Rotation, or The Residence, and confirm the person cannot travel to a shop.",
  "/memberships/request",
);

export default function MembershipRequestPage() {
  return (
    <>
      <PageHero eyebrow="Memberships" title={<>Request a <Gold>membership</Gold>.</>}>
        Memberships are in the home, for someone who is homebound, ill, or unable to travel to a shop. Choose a plan, or open this page from a plan card and that plan is already selected. The first visit goes on the calendar with the membership. The monthly charge starts on Stripe after you accept the terms. Mike still confirms the visit time.
      </PageHero>
      <section className="py-16">
        <Container>
          <div className="rounded-2xl border border-white/10 bg-card p-6 md:p-10">
            <h2 className="font-display text-4xl leading-none">Request a membership</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
              The first visit is held on the calendar and counts toward the month. A later visit can use the house-call form with the same email and plan.
            </p>
            <div className="mt-8">
              <MembershipIntake configured={isIntakeConfigured()} />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
