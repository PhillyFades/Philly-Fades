import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Container, CtaBand, Photo, Section, NewTabNote } from "@/components/ui";
import { programCards } from "@/content/programs";
import { requestPath } from "@/content/requests";
import { site } from "@/content/site";

// One template for the individual service pages and the partnership program pages.
export function ProgramView({
  eyebrow,
  title,
  lede,
  points,
  sections,
  image,
  imageAlt,
  bookHref = "/book",
  partnerType,
  partnerHeading,
  partnerIntro,
  kind = "individual",
  path,
  children,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  points: readonly string[];
  sections: readonly { heading: string; body: string }[];
  image: string;
  imageAlt: string;
  bookHref?: string;
  partnerType: string;
  partnerHeading: string;
  partnerIntro: string;
  kind?: "individual" | "partnership";
  path?: string;
  children?: ReactNode;
}) {
  const partnerHref = requestPath(partnerType);
  const individual = kind === "individual";
  return (
    <>
      <section className="pb-12 pt-32 md:pb-20 md:pt-44">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.25fr_0.75fr]">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="type-h1 mt-5 text-white">{title}</h1>
            <p className="type-lead mt-6 max-w-2xl">{lede}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              {individual ? (
                <>
                  <Button href={bookHref}>Book a visit</Button>
                  <Button href={site.phoneHref} variant="ghost">
                    Call {site.phone}
                  </Button>
                </>
              ) : (
                <>
                  <Button href={partnerHref}>Partnership inquiry</Button>
                  <Button href="/programs" variant="ghost">
                    All partnerships
                  </Button>
                </>
              )}
            </div>
          </div>
          {/* Phones see the photo as a wide banner under the buttons; from lg up it is the portrait beside the text. */}
          <Photo
            src={image}
            alt={imageAlt}
            className="aspect-[16/10] lg:aspect-[4/5]"
            sizes="(min-width: 1024px) 30vw, (min-width: 768px) 90vw, 100vw"
          />
        </Container>
      </section>

      <Section ruled>
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="panel h-fit rounded-2xl border border-white/10 p-6 md:p-8 lg:sticky lg:top-28">
            <ul className="space-y-4">
              {points.map((point) => (
                <li key={point} className="flex gap-3 text-base leading-7 text-white">
                  <span aria-hidden className="text-sun">
                    ✓
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            {individual && (
              <Button href="/memberships" variant="link" className="mt-4">
                Visits on a schedule? See care plans
              </Button>
            )}
          </div>
          <div className="space-y-10">
            {sections.map((section) => (
              <div key={section.heading}>
                <h2 className="type-h3 text-white">{section.heading}</h2>
                <p className="mt-3 text-lg leading-[1.65] text-soft">{section.body}</p>
              </div>
            ))}
            <div className="border-t border-white/10 pt-8">
              <h2 className="type-h3 text-white">{partnerHeading}</h2>
              <p className="mt-3 text-base leading-7 text-soft">{partnerIntro}</p>
              <Button href={partnerHref} variant="link" className="mt-2">
                {individual ? "Facility or agency inquiry" : "Partnership inquiry"}
              </Button>
              {children}
            </div>
            <p className="text-sm leading-6 text-muted">
              {individual ? "" : "This is a partnership program, not an individual booking. "}
              Can the person travel? Then the shop is the right place:{" "}
              <a href={site.inShopUrl} className="text-sun hover:underline" target="_blank" rel="noreferrer">
                {site.inShopLabel}
                <NewTabNote />
              </a>
              .
            </p>
          </div>
        </div>
      </Section>
      {individual ? null : (
        // A coordinator often runs more than one kind of program, so the sibling pages are one tap away.
        <nav aria-label="Other partnerships" className="pb-12 md:pb-16">
          <Container>
            <p className="eyebrow">Other partnerships</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {programCards
                .filter((card) => card.href !== path)
                .map((card) => (
                  <Link
                    key={card.href}
                    href={card.href}
                    className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm font-medium text-white hover:border-sun"
                  >
                    {card.name}
                  </Link>
                ))}
            </div>
          </Container>
        </nav>
      )}
      <CtaBand partnership={!individual} partnerHref={partnerHref} bookHref={bookHref} />
    </>
  );
}
