import { Suspense } from "react";
import { redirect } from "next/navigation";
import { EventsHashRedirect } from "@/components/EventsHashRedirect";
import { InstagramEmbed } from "@/components/InstagramEmbed";
import { Button, CtaBand, PageHero, RuledList, Section, SectionHeader } from "@/components/ui";
import { eventPartners, eventTypes } from "@/content/events";
import { requestPath } from "@/content/requests";
import { site } from "@/content/site";
import { copyOf, getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Community events and partnership days",
  "Community, school, and sponsored barber days with Mike Webb Jr.’s mobile van, booked in 4-hour blocks under an organizational or sponsorship agreement.",
  "/events",
);

async function EventsQueryRedirect({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  if (type) redirect(requestPath(type));
  return null;
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const catalog = await getPublicCatalog();
  const past = catalog.events.filter((item) => item.kind === "past");
  const upcoming = catalog.events.filter((item) => item.kind === "upcoming");
  return (
    <>
      <Suspense fallback={null}>
        <EventsQueryRedirect searchParams={searchParams} />
      </Suspense>
      <EventsHashRedirect />
      <PageHero
        eyebrow="Partnerships · Community events"
        title={`${copyOf(catalog, "events.hero.lead")} ${copyOf(catalog, "events.hero.accent")}.`}
        actions={
          <>
            <Button href="/request?type=community-event">Partnership inquiry</Button>
            <Button href="/programs" variant="ghost">
              All partnerships
            </Button>
          </>
        }
      >
        <p>{copyOf(catalog, "events.intro")}</p>
        <p className="text-base text-muted">
          Events run under an organizational or sponsorship agreement, not as individual bookings. Barber count, setup, scope, and price are agreed with {site.barber} before the date is held. Nothing on this page is a rate.
        </p>
      </PageHero>

      <Section ruled>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeader eyebrow="Kinds of event days" title="One van, a lot of rooms." />
          <RuledList items={eventTypes.map((item) => ({ title: item.name, body: item.summary, href: requestPath(item.id) }))} />
        </div>
      </Section>

      <Section ruled id="past-events">
        <SectionHeader eyebrow="Past events" title="Days the van already worked." className="mb-10">
          Partners we{"’"}ve worked with: {eventPartners.join(", ")}.
        </SectionHeader>
        <div className="grid gap-5 lg:grid-cols-3">
          {past.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-2xl border border-white/10 bg-card">
              {item.instagramUrl ? <InstagramEmbed url={item.instagramUrl} caption={item.title} /> : null}
              <div className="p-6">
                <h3 className="type-h3 text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-white">
                  {item.eventDate}
                  {item.location ? ` · ${item.location}` : ""}
                </p>
                <p className="mt-3 text-base leading-7 text-soft">{item.description}</p>
                {item.instagramUrl ? (
                  <Button href={item.instagramUrl} external variant="link" className="mt-2">
                    View on Instagram
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section ruled>
        <SectionHeader eyebrow="Upcoming events" title={upcoming.length ? "Dates on the calendar." : "New dates posted soon."} className="mb-8">
          {upcoming.length ? null : (
            <>
              Watch Instagram for the next one.{" "}
              <a href={site.instagramUrl} target="_blank" rel="noreferrer" className="text-sun hover:underline">
                Follow {site.instagramHandle}
              </a>
            </>
          )}
        </SectionHeader>
        {upcoming.length ? (
          <div className="grid gap-5 md:grid-cols-2">
            {upcoming.map((item) => (
              <article key={item.id} className="rounded-2xl border border-white/10 bg-card p-6">
                <h3 className="type-h3 text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-white">{item.eventDate}</p>
                <p className="mt-3 text-base leading-7 text-soft">{item.description}</p>
              </article>
            ))}
          </div>
        ) : null}
      </Section>

      <CtaBand partnership />
    </>
  );
}
