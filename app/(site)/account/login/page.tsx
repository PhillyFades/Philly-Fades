import { Container, PageHero } from "@/components/ui";
import { ResetForm, SignInForm } from "../forms";

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function ClientLoginPage() {
  return (
    <>
      <PageHero eyebrow="Your account" title="Sign in.">
        See your home visits and care plan. Mike sets up each account, so if you do not have one yet, ask him for an invite.
      </PageHero>
      <section className="pb-16">
        <Container className="max-w-xl space-y-12">
          <SignInForm />
          <div>
            <h2 className="font-display text-2xl text-white">Forgot your password?</h2>
            <p className="mb-5 mt-2 text-sm leading-6 text-white/70">We will send a link to choose a new one.</p>
            <ResetForm />
          </div>
        </Container>
      </section>
    </>
  );
}
