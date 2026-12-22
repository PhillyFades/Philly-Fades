import { Container, PageHero } from "@/components/ui";
import { ResetForm, SignInForm } from "../forms";
import { site } from "@/content/site";

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function ClientLoginPage() {
  return (
    <>
      <PageHero eyebrow="Your account" title="Sign in.">
        See your home visits and care plan. Mike sets up each account, so if you do not have one yet, call or text him at{" "}
        <a href={site.phoneHref} className="whitespace-nowrap text-sun underline underline-offset-4">
          {site.phone}
        </a>{" "}
        for an invite.
      </PageHero>
      <section className="pb-16">
        <Container>
          <div className="max-w-xl space-y-8">
            <SignInForm />
            {/* Folded away so the page has one main button; native details needs no script. */}
            <details className="border-t border-line pt-4">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-sm font-medium text-sun hover:underline [&::-webkit-details-marker]:hidden">
                Forgot your password?
              </summary>
              <p className="mb-5 mt-2 text-sm leading-6 text-soft">We will send a link to choose a new one.</p>
              <ResetForm />
            </details>
          </div>
        </Container>
      </section>
    </>
  );
}
