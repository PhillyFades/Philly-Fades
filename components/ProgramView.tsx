import Image from "next/image";
import type { ReactNode } from "react";
import { Button, Container, Eyebrow, Gold } from "@/components/ui";
import { requestPath } from "@/content/requests";

export function ProgramView({
  eyebrow,
  titleBefore,
  highlight,
  titleAfter,
  lede,
  points,
  sections,
  image,
  imageAlt,
  bookHref,
  partnerType,
  partnerHeading,
  partnerIntro,
  kind = "individual",
  children,
}: {
  eyebrow: string;
  titleBefore: string;
  highlight: string;
  titleAfter: string;
  lede: string;
  points: readonly string[];
  sections: readonly { heading: string; body: string }[];
  image: string;
  imageAlt: string;
  bookHref: string;
  partnerType: string;
  partnerHeading: string;
  partnerIntro: string;
  kind?: "individual" | "partnership";
  children?: ReactNode;
}) {
  const partnerHref = requestPath(partnerType);
  return (
    <>
      <section className="relative overflow-hidden pt-32 pb-16 md:pt-40">
        <Container className="relative grid items-end gap-8 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="mt-4 font-display text-[clamp(2.3rem,5vw,4rem)] leading-[1] tracking-[-0.02em]">
              {titleBefore} <Gold>{highlight}</Gold> {titleAfter}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-[1.65] text-white/70">{lede}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {kind === "individual" ? (
                <>
                  <Button href={bookHref}>Check eligibility and book</Button>
                  <Button href={partnerHref} variant="ghost">
                    Facility or agency inquiry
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
          <div className="relative hidden aspect-[4/5] overflow-hidden rounded-3xl border border-white/10 lg:block">
            <Image src={image} alt={imageAlt} fill className="object-cover" sizes="30vw" />
          </div>
        </Container>
      </section>
      <section className="py-14 md:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <ul className="panel h-fit divide-y divide-white/10 rounded-3xl border border-white/10">
            {points.map((point) => (
              <li key={point} className="px-6 py-5 text-base leading-7 text-white/85">
                {point}
              </li>
            ))}
          </ul>
          <div className="space-y-8">
            {sections.map((section) => (
              <div key={section.heading}>
                <h2 className="font-display text-2xl leading-tight md:text-3xl">{section.heading}</h2>
                <p className="mt-4 text-lg leading-[1.65] text-white/65">{section.body}</p>
              </div>
            ))}
            <p className="text-sm leading-6 text-muted">
              {kind === "partnership" ? "This is a partnership program, not an individual booking. " : ""}
              Can the client travel? Then the shop is the right place:{" "}
              <a
                href="https://barbers-on-broad-llc.square.site"
                className="text-sun hover:underline"
                target="_blank"
                rel="noreferrer"
              >
                Book an in-shop chair in North Philly
              </a>
              .
            </p>
          </div>
        </Container>
      </section>
      <section className="pb-24">
        <Container>
          <div className="panel rounded-3xl border border-white/10 p-7 md:p-10">
            <h2 className="font-display text-3xl leading-tight">{partnerHeading}</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{partnerIntro}</p>
            <div className="mt-6">
              <Button href={partnerHref}>{kind === "individual" ? "Facility or agency inquiry" : "Partnership inquiry"}</Button>
            </div>
            {children}
          </div>
        </Container>
      </section>
    </>
  );
}
