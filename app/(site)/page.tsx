import Image from "next/image";
import Link from "next/link";
import { Button, CtaBand, PageHero, Photo, RuledList, Section, SectionHeader, Steps, NewTabNote } from "@/components/ui";
import { MembershipGrid } from "@/components/Offers";
import { barberLicenseLabel, servedGroups } from "@/content/compliance";
import { site, van } from "@/content/site";
import { copyOf, getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Homebound and medically necessary barber visits in Philadelphia",
  "Licensed mobile barber visits for people who cannot get to a shop: homebound seniors, medical recovery, sensory-safe clients, and residents of hospitals and care facilities across Philadelphia, Montgomery, and Chester Counties.",
  "/",
);

const visitSteps = [
  {
    title: "Tell us who it is for",
    body: "A short intake asks why the person cannot get to a shop and where they are. A family member, caregiver or case manager can fill it in.",
  },
  {
    title: "Mike confirms the time and total",
    body: `He calls or texts to set the time. Home visits start at ${site.houseCallFrom}, and nothing is charged when you send the form.`,
  },
  {
    title: "A full cut, at their pace",
    body: "Mike arrives with a closed, sanitized kit and works in whatever room they are in. Family and aides are welcome to stay.",
  },
];

export default async function HomePage() {
  const catalog = await getPublicCatalog();
  const nextEvent = catalog.events.find((item) => item.kind === "upcoming");
  const plans = catalog.plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    priceMonthlyCents: plan.priceCents,
    cuts: plan.cuts,
    summary: plan.summary,
    perks: plan.features,
    featured: plan.featured,
  }));
  return (
    <>
      <PageHero
        display
        eyebrow="Licensed home barber service · Philadelphia"
        title={`${copyOf(catalog, "home.hero.lead")} ${copyOf(catalog, "home.hero.accent")}.`}
        actions={
          <>
            <Button href="/book">Book a visit</Button>
            <Button href={site.phoneHref} variant="ghost">
              Call {site.phone}
            </Button>
          </>
        }
        media={
          <Image
            src={van.src}
            alt={van.alt}
            width={van.width}
            height={van.height}
            priority
            className="h-auto w-full"
            sizes="(min-width: 1024px) 45vw, 100vw"
          />
        }
      >
        <p>{copyOf(catalog, "home.hero.subheadline")}</p>
        <p className="text-sm text-muted">
          PA licensed barber #{barberLicenseLabel()} · Home visits from {site.houseCallFrom} · {site.serviceArea}
        </p>
      </PageHero>

      <Section ruled>
        <SectionHeader eyebrow="How a visit works" title="Three steps from the first call to a fresh cut." className="mb-10" />
        <Steps items={visitSteps} />
      </Section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeader
            eyebrow="Who we serve"
            title="One client, one chair, at their bedside or front room."
            action={
              <Button href="/services" variant="link">
                Who qualifies
              </Button>
            }
          >
            Every out-of-shop visit starts with an eligibility intake. If the person can get to a barbershop, the shop is where they belong.
          </SectionHeader>
          <RuledList numbered items={servedGroups} />
        </div>
      </Section>

      <Section ruled>
        <SectionHeader
          eyebrow="Care plans"
          title="Monthly care plans for regular visits."
          action={
            <Button href="/memberships" variant="ghost">
              How care plans work
            </Button>
          }
        >
          For eligible clients who need a barber on a schedule. Plans renew monthly until you cancel, and unused cuts carry over.
        </SectionHeader>
        <div className="mt-10">
          <MembershipGrid plans={plans} swipe />
        </div>
      </Section>

      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <Photo
            src="/images/mike-webb.webp"
            alt="Mike Webb Jr. lining up a haircut in black gloves."
            className="mx-auto aspect-[4/5] w-full max-w-sm"
            sizes="(min-width: 1024px) 380px, 80vw"
          />
          <SectionHeader
            eyebrow="The barber"
            title="Mike Webb Jr., Pennsylvania licensed barber."
            action={
              <div className="flex flex-wrap gap-3">
                <Button href="/about" variant="ghost">
                  About Mike
                </Button>
                <Button href="/gallery" variant="ghost">
                  See his work
                </Button>
              </div>
            }
          >
            <p>
              Owner of {site.legalName}. He works at the client’s pace, in whatever room they are in, with a closed, sanitized kit and the same finish he would give in a shop.
            </p>
            <p className="mt-4 text-base text-muted">
              BuzzitForward and{" "}
              <a href={site.communityCareCutsUrl} target="_blank" rel="noreferrer" className="text-sun hover:underline">
                Community Care Cuts
                <NewTabNote />
              </a>{" "}
              are the community side of the work: subsidized visits arranged with senior buildings and local programs.
            </p>
          </SectionHeader>
        </div>
      </Section>

      <Section ruled>
        <SectionHeader
          eyebrow="Community & Institutional Partnerships"
          title="Organizations book separately."
          action={
            <div className="flex flex-wrap gap-3">
              <Button href="/programs" variant="ghost">
                See partnerships
              </Button>
              <Button href="/request" variant="link">
                Partnership inquiry
              </Button>
            </div>
          }
        >
          {copyOf(catalog, "home.events.intro")}
        </SectionHeader>
        {nextEvent ? (
          <Link href="/events" className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-white/10 bg-card px-5 py-4 text-base text-white hover:border-sun">
            <span className="eyebrow">Next community event</span>
            <span>
              {nextEvent.title} · {nextEvent.eventDate}
              {nextEvent.location ? ` · ${nextEvent.location}` : ""}
              <span className="ml-2 text-sun" aria-hidden="true">
                →
              </span>
            </span>
          </Link>
        ) : null}
      </Section>

      <CtaBand />
    </>
  );
}
