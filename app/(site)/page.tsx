import Image from "next/image";
import Link from "next/link";
import { Button, Container, Eyebrow, Gold } from "@/components/ui";
import {
  complianceStatement,
  complianceTitle,
  eligibilityStatement,
  qualifyingReasons,
  servedGroups,
} from "@/content/compliance";
import { communityLinks, howItWorks, site, van } from "@/content/site";
import { copyOf, getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Homebound and medically necessary barber visits in Philadelphia",
  "Licensed mobile barber visits for people who cannot get to a shop: homebound seniors, medical recovery, sensory-safe clients, and residents of hospitals and care facilities across Philadelphia, Montgomery, and Chester Counties.",
  "/",
);

export default async function HomePage() {
  const catalog = await getPublicCatalog();
  return (
    <>
      <section className="relative overflow-hidden">
        <Image
          src={van.src}
          alt=""
          fill
          priority
          unoptimized
          className="object-cover object-[38%_center] opacity-45"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/75 to-ink" />
        <Container className="relative grid gap-10 pb-20 pt-36 md:pt-44 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <Eyebrow>Licensed homebound barber service · Philadelphia</Eyebrow>
            <h1 className="mt-5 font-display text-[clamp(2.6rem,6vw,4.8rem)] leading-[0.98] tracking-[-0.02em]">
              {copyOf(catalog, "home.hero.lead")} <Gold>{copyOf(catalog, "home.hero.accent")}</Gold>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-[1.65] text-white/75">{copyOf(catalog, "home.hero.subheadline")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button href="/book">Check eligibility and book</Button>
              <Button href={site.phoneHref} variant="ghost">
                Call {site.phone}
              </Button>
            </div>
          </div>
          <aside className="panel rounded-3xl border border-white/12 p-6 md:p-8" aria-labelledby="hero-compliance">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Before you book</p>
            <h2 id="hero-compliance" className="mt-3 font-display text-2xl leading-tight">
              {complianceTitle}
            </h2>
            <p className="mt-4 text-[0.95rem] leading-7 text-white/80">{complianceStatement()}</p>
            <p className="mt-3 text-[0.95rem] leading-7 text-white/65">{eligibilityStatement}</p>
          </aside>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Eyebrow>Who we serve</Eyebrow>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.2rem)] leading-[1.02] tracking-[-0.015em]">
              One client, one chair, at their bedside or front room.
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-white/65">
              Every out-of-shop visit starts with an eligibility intake. If the person can get to a barbershop, the shop is where they belong.
            </p>
            <Link href="/services" className="mt-6 inline-block text-sm font-semibold text-sun hover:underline">
              Eligibility in detail
            </Link>
          </div>
          <ol className="divide-y divide-white/10 border-y border-white/10">
            {servedGroups.map((group, index) => (
              <li key={group.title} className="grid grid-cols-[2.5rem_1fr] gap-4 py-6">
                <span className="pt-1 font-mono text-xs text-gold">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-display text-xl leading-tight">{group.title}</h3>
                  <p className="mt-2 text-base leading-7 text-white/65">{group.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-20 md:py-24">
        <Container>
          <div className="panel overflow-hidden rounded-3xl border border-white/10">
            <div className="grid lg:grid-cols-[1fr_1fr]">
              <div className="p-7 md:p-10">
                <Eyebrow>How a visit is dispatched</Eyebrow>
                <h2 className="mt-4 font-display text-[clamp(1.9rem,3.6vw,2.8rem)] leading-[1.05]">
                  Screened, logged, then sent.
                </h2>
                <ol className="mt-8 space-y-7">
                  {howItWorks.map((item) => (
                    <li key={item.step} className="grid grid-cols-[2.5rem_1fr] gap-4">
                      <span className="pt-0.5 font-mono text-xs text-gold">{item.step}</span>
                      <div>
                        <h3 className="font-medium text-white">{item.title}</h3>
                        <p className="mt-1.5 text-[0.95rem] leading-7 text-white/65">{item.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="border-t border-white/10 p-7 md:p-10 lg:border-l lg:border-t-0">
                <p className="text-sm font-medium text-white">The intake asks for one qualifying reason</p>
                <ul className="mt-5 space-y-2.5">
                  {qualifyingReasons.map((reason) => (
                    <li key={reason.id} className="rounded-xl border border-white/10 px-4 py-3 text-[0.95rem] text-white/85">
                      {reason.label}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-sm leading-6 text-white/60">
                  Home visits start at {site.houseCallFrom}. Distance and time of day can add to the total, which is confirmed before the visit. {site.cancellation}
                </p>
                <div className="mt-6">
                  <Button href="/book">Start the intake</Button>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container className="grid items-center gap-12 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl border border-white/10">
            <Image
              src="/images/mike-webb.webp"
              alt="Mike Webb Jr. lining up a haircut in black gloves."
              fill
              className="object-cover"
              sizes="(min-width: 1024px) 380px, 80vw"
            />
          </div>
          <div>
            <Eyebrow>The barber</Eyebrow>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.2rem)] leading-[1.02] tracking-[-0.015em]">
              Mike Webb Jr., Pennsylvania licensed barber.
            </h2>
            <p className="mt-5 text-lg leading-[1.65] text-white/70">
              Owner of {site.legalName}. He works at the client’s pace, in whatever room they are in, with a closed, sanitized kit and the same finish he would give in a shop.
            </p>
            <p className="mt-4 text-base leading-7 text-white/60">
              BuzzitForward and{" "}
              <a href={site.communityCareCutsUrl} className="text-sun hover:underline">
                Community Care Cuts
              </a>{" "}
              are the community side of the work: subsidized visits arranged with senior buildings and local programs.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/about" variant="ghost">
                About Mike
              </Button>
              <Button href="/gallery" variant="ghost">
                See his work
              </Button>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-white/10 py-20 md:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1fr]">
          <div>
            <Eyebrow>Community &amp; Institutional Partnerships</Eyebrow>
            <h2 className="mt-4 font-display text-[clamp(1.9rem,3.8vw,2.9rem)] leading-[1.05]">
              Sponsored days run separately.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-7 text-white/65">{copyOf(catalog, "home.events.intro")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/programs">See partnerships</Button>
              <Button href="/request" variant="ghost">
                Partnership inquiry
              </Button>
            </div>
          </div>
          <ul className="grid self-start content-start gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2">
            {communityLinks.map((item) => (
              <li key={item.href} className="bg-ink/80">
                <Link href={item.href} className="flex h-full items-center justify-between gap-4 px-5 py-5 text-[0.95rem] text-white/85 hover:bg-white/[0.04] hover:text-white">
                  {item.label}
                  <span aria-hidden className="text-gold">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
