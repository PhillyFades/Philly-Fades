import { Suspense } from "react";
import { Container, PageHero } from "@/components/ui";
import { WelcomeForm } from "../forms";

export const metadata = { title: "Welcome", robots: { index: false, follow: false } };

async function WelcomePageBody({ searchParams }: { searchParams: Promise<{ token?: string; type?: string }> }) {
  const { token = "", type = "magiclink" } = await searchParams;
  return (
    <>
      <PageHero eyebrow="Your account" title="Welcome.">
        {type === "recovery" ? "Press Continue to choose a new password." : "Press Continue to choose a password and fill in your details. It takes about two minutes."}
      </PageHero>
      <section className="pb-16">
        <Container>
          <div className="max-w-xl">
            <WelcomeForm token={token} type={type} />
          </div>
        </Container>
      </section>
    </>
  );
}

export default function WelcomePage({ searchParams }: { searchParams: Promise<{ token?: string; type?: string; password?: string }> }) {
  return (
    <Suspense fallback={<p className="px-5 pt-40 text-center text-soft">Loading…</p>}>
      <WelcomePageBody searchParams={searchParams} />
    </Suspense>
  );
}
