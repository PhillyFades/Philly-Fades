import Link from "next/link";
import { VisitRequestForm } from "@/components/PublicForms";
import { Button, Container, PageHero } from "@/components/ui";
import { site } from "@/content/site";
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
      <PageHero
        eyebrow="Partnership inquiry"
        title="Tell us what you need."
        actions={
          <>
            <Button href={site.phoneHref} variant="ghost">
              Call {site.phone}
            </Button>
            <Button href={`mailto:${site.email}`} variant="ghost">
              Email Mike
            </Button>
          </>
        }
      >
        Events and partner visits use this one form. <Link href="/book" className="text-sun hover:underline">Home visits</Link> and <Link href="/memberships" className="text-sun hover:underline">care plans</Link> have their own pages. Mike confirms the date, the crew, and the price after he reads this.
      </PageHero>
      <section className="pb-16 md:pb-24">
        <Container>
          <div className="form-surface mx-auto max-w-4xl rounded-2xl border border-white/15 p-6 md:p-10">
            <VisitRequestForm configured={isIntakeConfigured()} />
          </div>
        </Container>
      </section>
    </>
  );
}
