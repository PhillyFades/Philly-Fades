import Image from "next/image";
import Link from "next/link";
import { Button, Container, Eyebrow, Gold } from "@/components/ui";
import { MembershipGrid } from "@/components/Offers";
import { servedGroups } from "@/content/compliance";
import { communityLinks, site, van } from "@/content/site";
import { copyOf, getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Homebound and medically necessary barber visits in Philadelphia",
  "Licensed mobile barber visits for people who cannot get to a shop: homebound seniors, medical recovery, sensory-safe clients, and residents of hospitals and care facilities across Philadelphia, Montgomery, and Chester Counties.",
  "/",
);

export default async function HomePage() {
  const catalog = await getPublicCatalog();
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
      <section className="relative overflow-hidden">
        <Container className="relative grid gap-10 pb-10 pt-32 md:pb-20 md:pt-44 lg:grid-cols-[1fr_1fr] lg:items-center">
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
          <Image
            src={van.src}
            alt={van.alt}
            width={van.width}
            height={van.height}
            priority
            className="h-auto w-full"
            sizes="(min-width: 1024px) 45vw, 100vw"
          />
        </Container>
      </section>

      <section className="py-14 md:py-28">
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

      <section className="border-t border-white/10 py-14 md:py-24">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <Eyebrow>Memberships</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(1.9rem,3.8vw,2.9rem)] leading-[1.05]">
                Monthly care plans for <Gold>regular</Gold> visits.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/65">
                For eligible clients who need a barber on a schedule. Plans renew monthly until you cancel, and unused cuts carry over.
              </p>
            </div>
            <Button href="/memberships" variant="ghost">
              Compare memberships
            </Button>
          </div>
          <div className="mt-10">
            <MembershipGrid plans={plans} />
          </div>
        </Container>
      </section>

      <section className="py-14 md:py-28">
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

      <section className="border-t border-white/10 py-14 md:py-24">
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
