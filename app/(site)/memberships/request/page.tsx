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
      <PageHero eyebrow="Recurring care plans" title={<>Care plan <Gold>intake</Gold>.</>}>
        Care plans are only for clients who cannot travel to a barbershop. Complete the eligibility intake, choose a plan and the first visit, and sign the certification. The monthly charge starts on Stripe after you accept the terms, and Mike confirms the visit time.
      </PageHero>
      <section className="py-16">
        <Container>
          <div className="form-surface rounded-2xl border border-white/15 p-6 md:p-10">
            <h2 className="font-display text-4xl leading-none">Care plan intake</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
              The first visit is held on the calendar and counts toward the month. A later visit can use the home-visit form with the same email and plan.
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
