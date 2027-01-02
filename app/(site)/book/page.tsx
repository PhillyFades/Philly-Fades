import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { HouseCallForm } from "@/components/PublicForms";
import { ComplianceNotice, Container, PageHero, NewTabNote } from "@/components/ui";
import { site } from "@/content/site";
import { accountFromUser, bookingDefaults } from "@/lib/accounts";
import { isIntakeConfigured } from "@/lib/supabase";
import { createSupabaseServer } from "@/lib/supabase/server";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Homebound barber visit intake",
  "Eligibility intake for homebound and medically necessary barber visits in Philadelphia, Montgomery, and Chester Counties.",
  "/book",
);

export default function BookPage() {
  return (
    <>
      <PageHero eyebrow="Book a home visit" title="Eligibility first, then the calendar.">
        For anyone who can’t get to a barbershop. Fill in the intake and sign, and Mike confirms a time with you.
      </PageHero>
      <section className="pb-16 md:pb-24">
        <Container className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="form-surface rounded-2xl border border-white/15 p-6 md:p-10">
            {/* Everyone gets the blank form at once; a signed-in client's copy streams in filled. */}
            <Suspense fallback={<HouseCallForm configured={isIntakeConfigured()} />}>
              <SignedInForm />
            </Suspense>
          </div>
          <aside className="grid gap-4 lg:sticky lg:top-24">
            {/* The form already says both of these above its button, so phones skip the repeat. */}
            <Fact title="What happens next" className="max-lg:hidden">
              Mike reads the intake, then calls or texts to confirm the time and the total. Nothing is charged when you send the form.
            </Fact>
            <Fact title="Price" className="max-lg:hidden">
              A home visit starts at {site.houseCallFrom}. Distance and time of day can add to that.
            </Fact>
            <nav aria-label="Other ways to book">
              <Fact title="Not the right form?">
                <span className="mt-1 grid">
                  <Link href="/memberships" className="flex min-h-11 items-center text-sun hover:underline">
                    Monthly care plan
                  </Link>
                  <Link href="/request" className="flex min-h-11 items-center text-sun hover:underline">
                    Partnership or facility visit
                  </Link>
                  <a href={site.inShopUrl} className="flex min-h-11 items-center text-sun hover:underline" target="_blank" rel="noreferrer">
                    Can travel? Book a chair at {site.dispatchShop}
                    <NewTabNote />
                  </a>
                </span>
              </Fact>
            </nav>
            <Fact title="Questions">
              Call or text{" "}
              <a href={site.phoneHref} className="text-sun hover:underline">
                {site.phone}
              </a>
              , or email
              <br />
              <a href={`mailto:${site.email}`} className="text-sun hover:underline">
                {site.email}
              </a>
            </Fact>
          </aside>
        </Container>
      </section>
      <Container className="pb-16">
        <ComplianceNotice />
      </Container>
    </>
  );
}

async function SignedInForm() {
  // Skip the auth call for visitors with no Supabase session cookie.
  const hasSession = (await cookies()).getAll().some((cookie) => cookie.name.startsWith("sb-"));
  const supabase = hasSession ? await createSupabaseServer() : null;
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  const account = user ? accountFromUser(user) : null;
  return <HouseCallForm configured={isIntakeConfigured()} defaults={account?.setUp ? bookingDefaults(account) : undefined} />;
}

function Fact({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`panel rounded-2xl border border-white/10 p-5 ${className}`}>
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <div className="inline-links mt-2 text-sm leading-6 text-soft">{children}</div>
    </section>
  );
}
