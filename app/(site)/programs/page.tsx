import Image from "next/image";
import Link from "next/link";
import { Button, Container, Eyebrow, Gold, PageHero } from "@/components/ui";
import { gallery } from "@/content/gallery";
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
      <PageHero eyebrow="Community & Institutional Partnerships" title={<>Sponsored and <Gold>organizational</Gold> visits.</>}>
        {copyOf(catalog, "programs.intro")}
        <p className="mt-4">
          These days run under an organizational or sponsorship agreement. They are not individual paid bookings. For one person who cannot get to a shop, use the{" "}
          <Link href="/book" className="text-sun hover:underline">
            homebound intake
          </Link>
          .
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/request">Partnership inquiry</Button>
          <Button href="/events" variant="ghost">
            Community events
          </Button>
        </div>
      </PageHero>

      <section className="py-10">
        <Container>
          <div className="relative aspect-[21/9] overflow-hidden rounded-3xl border border-white/10">
            <Image src={van.src} alt={van.alt} fill unoptimized className="object-cover object-[38%_center]" sizes="(min-width: 1200px) 1150px, 100vw" />
          </div>
        </Container>
      </section>

      <section className="py-16 md:py-20">
        <Container>
          <Eyebrow>Partner programs</Eyebrow>
          <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {programCards.map((program) => (
              <li key={program.name}>
                <Link href={program.href} className="group grid items-center gap-5 py-6 sm:grid-cols-[7rem_1fr_auto] sm:gap-8">
                  <span className="relative block aspect-square w-28 overflow-hidden rounded-2xl border border-white/10">
                    <Image src={program.image} alt={program.imageAlt} fill className="object-cover" sizes="112px" />
                  </span>
                  <span>
                    <span className="block font-display text-2xl leading-tight group-hover:text-sun">{program.name}</span>
                    <span className="mt-2 block max-w-2xl text-[0.95rem] leading-7 text-white/65">{program.serves}</span>
                  </span>
                  <span aria-hidden className="hidden text-gold sm:block">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-16 md:py-20">
        <Container>
          <div className="panel grid gap-10 rounded-3xl border border-white/10 p-7 md:p-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <Eyebrow>How a partnership works</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(1.9rem,3.6vw,2.8rem)] leading-[1.05]">Agreement first, then the date.</h2>
              <p className="mt-5 text-base leading-7 text-white/65">
                Partnership days are priced and scheduled with Mike after the inquiry. Questions: {site.phone} or{" "}
                <a href={`mailto:${site.email}`} className="text-sun hover:underline">
                  {site.email}
                </a>
                .
              </p>
            </div>
            <ol className="space-y-7">
              {agreement.map((item, index) => (
                <li key={item.title} className="grid grid-cols-[2.5rem_1fr] gap-4">
                  <span className="pt-0.5 font-mono text-xs text-gold">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-medium text-white">{item.title}</h3>
                    <p className="mt-1.5 text-[0.95rem] leading-7 text-white/65">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section className="py-16">
        <Container className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl leading-none">Mike’s work</h2>
          <Link href="/gallery" className="text-sm font-semibold text-sun hover:underline">
            Full gallery
          </Link>
        </Container>
        <Container className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {gallery.slice(0, 6).map((photo) => (
            <div key={photo.src} className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/10">
              <Image src={photo.src} alt={photo.alt} fill className="object-cover" sizes="(min-width: 1024px) 180px, 45vw" />
            </div>
          ))}
        </Container>
      </section>
    </>
  );
}
