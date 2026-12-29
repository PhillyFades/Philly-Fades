import Image from "next/image";
import Link from "next/link";
import { Button, CtaBand, PageHero, Section, SectionHeader, Steps } from "@/components/ui";
import { programCards } from "@/content/programs";
import { site, van } from "@/content/site";
import { copyOf, getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Community & Institutional Partnerships",
  "School, National Guard, veteran, shelter, foundation, and care-facility visits arranged under an organizational or sponsorship agreement with Mike Webb Jr. of Philly Fades Buzz Boxx.",
  "/programs",
);

const agreement = [
  {
    title: "Tell us the organization",
    body: "Who you serve, the building, the expected headcount, and whether a sponsor or the organization is covering the visits.",
  },
  {
    title: "Agree the scope",
    body: "Date, hours, number of chairs, staffing, and price are set in writing before anything goes on the calendar.",
  },
  {
    title: "Your staff lead the room",
    body: "The coordinator or site lead who already has the trust makes the introductions. Mike follows that lead and works at each person’s pace.",
  },
  {
    title: "Clean setup, clean pack-out",
    body: "A closed, sanitized kit, a defined workspace, and nothing left behind. The day is logged under the agreement.",
  },
];

export default async function ProgramsPage() {
  const catalog = await getPublicCatalog();
  return (
    <>
      <PageHero
        eyebrow="Community & Institutional Partnerships"
        title="Sponsored and organizational visits."
        actions={
          <>
            <Button href="/request">Partnership inquiry</Button>
            <Button href="/events" variant="ghost">
              Community events
            </Button>
          </>
        }
        media={
          <Image src={van.src} alt={van.alt} width={van.width} height={van.height} priority className="h-auto w-full" sizes="(min-width: 1024px) 45vw, 100vw" />
        }
      >
        <p>{copyOf(catalog, "programs.intro")}</p>
        <p className="text-base text-muted">
          These days are not individual paid bookings. For one person who cannot get to a shop, use the{" "}
          <Link href="/book" className="text-sun hover:underline">
            home visit intake
          </Link>
          .
        </p>
      </PageHero>

      <Section ruled>
        <SectionHeader eyebrow="Partner programs" title="Who Mike works with." className="mb-10" />
        <ul className="divide-y divide-white/10 border-y border-white/10">
          {programCards.map((program) => (
            <li key={program.name}>
              <Link href={program.href} className="group grid grid-cols-[3.5rem_1fr] items-start gap-4 py-5 sm:grid-cols-[6rem_1fr_auto] sm:items-center sm:gap-8">
                <span className="relative block aspect-square overflow-hidden rounded-xl border border-white/10">
                  <Image src={program.image} alt={program.imageAlt} fill className="object-cover" sizes="96px" />
                </span>
                <span className="min-w-0">
                  <span className="type-h3 block text-white group-hover:text-sun">
                    {program.name}
                    <span aria-hidden className="text-gold sm:hidden">{"\u00a0"}→</span>
                  </span>
                  <span className="mt-2 block max-w-2xl text-base leading-7 text-soft">{program.serves}</span>
                </span>
                {/* Phones move the arrow after the name and shrink the photo so the text gets the width. */}
                <span aria-hidden className="text-gold max-sm:hidden">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section ruled>
        <SectionHeader eyebrow="How a partnership works" title="Agreement first, then the date." className="mb-10">
          Partnership days are priced and scheduled with Mike after the inquiry. Questions:{" "}
          <a href={site.phoneHref} className="text-sun hover:underline">
            {site.phone}
          </a>{" "}
          or{" "}
          <a href={`mailto:${site.email}`} className="text-sun hover:underline">
            {site.email}
          </a>
          .
        </SectionHeader>
        <Steps items={agreement} />
      </Section>

      <CtaBand partnership />
    </>
  );
}
