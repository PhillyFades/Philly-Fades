import { MembershipIntake } from "@/components/PublicForms";
import { Container, PageHero } from "@/components/ui";
import { isIntakeConfigured } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Request a care plan",
  "Request a Philly Fades Buzz Boxx care plan. Cuts happen in the home. Choose The Lineup, The Rotation, or The Residence, and confirm the person cannot travel to a shop.",
  "/memberships/request",
);

export default function MembershipRequestPage() {
  return (
    <>
      <PageHero eyebrow="Care plans" title="Care plan intake.">
        Care plans are only for clients who cannot travel to a barbershop. Complete the eligibility intake, choose a plan and the first visit, and sign the certification. The monthly charge starts on Stripe after you accept the terms, and Mike confirms the visit time.
      </PageHero>
      <section className="pb-16 md:pb-24">
        <Container>
          <div className="form-surface mx-auto max-w-4xl rounded-2xl border border-white/15 p-6 md:p-10">
            <MembershipIntake configured={isIntakeConfigured()} />
          </div>
        </Container>
      </section>
    </>
  );
}
