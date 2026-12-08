import { VisitRequestForm } from "@/components/PublicForms";
import { Container, Gold, PageHero } from "@/components/ui";
import { isIntakeConfigured } from "@/lib/supabase";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Request a visit",
  "One request form for Philly Fades Buzz Boxx events and programs. Community days, senior buildings, sensory visits, veterans, outreach, youth, and corporate bookings. Mike follows up to plan the day.",
  "/request",
);

export default function RequestPage() {
  return (
    <>
      <PageHero eyebrow="Events and programs" title={<>Tell us what you <Gold>need</Gold>.</>}>
        Events and partner visits use this one form. Home-visit bookings and memberships stay on their own pages. Mike confirms the date, the crew, and the price after he reads this.
      </PageHero>
      <section className="py-16">
        <Container>
          <div className="form-surface rounded-2xl border border-white/15 p-6 md:p-10">
            <VisitRequestForm configured={isIntakeConfigured()} />
          </div>
        </Container>
      </section>
    </>
  );
}
