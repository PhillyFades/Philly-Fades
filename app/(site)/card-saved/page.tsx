import { Suspense } from "react";
import { Container, PageHero } from "@/components/ui";
import { site } from "@/content/site";

export const metadata = {
  title: "Card for your home visit",
  robots: { index: false, follow: false },
};

export default function CardSavedPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  return (
    <Suspense fallback={<Body cancelled={false} />}>
      <Saved searchParams={searchParams} />
    </Suspense>
  );
}

async function Saved({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const { cancelled } = await searchParams;
  return <Body cancelled={Boolean(cancelled)} />;
}

function Body({ cancelled }: { cancelled: boolean }) {
  return (
    <>
      <PageHero eyebrow="Home visit" title={cancelled ? "No card was saved." : "Your card is saved."}>
        {cancelled
          ? "Your visit request is still saved. Mike will reach out about payment before the visit."
          : "Nothing has been charged. Mike confirms the time and total with you first, and the card is charged after the visit."}
      </PageHero>
      <section className="py-16">
        <Container className="max-w-3xl space-y-4 text-base leading-7 text-muted">
          <p>{site.cancellation}</p>
          <p>
            Questions? Call <a href={site.phoneHref} className="text-sun hover:underline">{site.phone}</a>.
          </p>
        </Container>
      </section>
    </>
  );
}
