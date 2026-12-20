import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Container, PageHero } from "@/components/ui";
import { accountFromUser } from "@/lib/accounts";
import { createSupabaseServer } from "@/lib/supabase/server";
import { ProfileForm } from "../forms";

export const metadata = { title: "Your details", robots: { index: false, follow: false } };

async function SetupPageBody({ searchParams }: { searchParams: Promise<{ password?: string }> }) {
  const supabase = await createSupabaseServer();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user) redirect("/account/login");
  const account = accountFromUser(user);
  const passwordRequired = !account.setUp || (await searchParams).password === "new";
  return (
    <>
      <PageHero eyebrow="Your account" title={account.setUp ? "Your details." : "Finish your account."}>
        {account.setUp
          ? "Keep these up to date so Mike arrives at the right place, ready for the visit."
          : "Choose a password, then check the details Mike will use for home visits."}
      </PageHero>
      <section className="pb-16">
        <Container>
          <div className="max-w-xl">
            <p className="mb-6 text-sm text-soft">Signed in as {account.email}</p>
            <ProfileForm account={account} passwordRequired={passwordRequired} />
          </div>
        </Container>
      </section>
    </>
  );
}

export default function SetupPage({ searchParams }: { searchParams: Promise<{ token?: string; type?: string; password?: string }> }) {
  return (
    <Suspense fallback={<p className="px-5 pt-40 text-center text-soft">Loading…</p>}>
      <SetupPageBody searchParams={searchParams} />
    </Suspense>
  );
}
