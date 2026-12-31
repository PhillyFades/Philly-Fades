import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { EventsHashRedirect } from "@/components/EventsHashRedirect";
import { InstagramEmbed } from "@/components/InstagramEmbed";
import { Button, CtaBand, PageHero, RuledList, Section, SectionHeader, NewTabNote } from "@/components/ui";
import { eventPartners, eventTypes } from "@/content/events";
import { requestPath } from "@/content/requests";
import { site } from "@/content/site";
import { barbers, massageRate, nailRate } from "@/content/event-services";
import { formatDollars } from "@/content/pricing";
import { copyOf, getPublicCatalog } from "@/lib/cms";
import { mapsUrl } from "@/lib/admin/clients";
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
  const upcomingSection = (
    <Section ruled>
      <SectionHeader eyebrow="Upcoming events" title={upcoming.length ? "Dates on the calendar." : "New dates posted soon."} className="mb-8">
        {upcoming.length ? null : (
          <>
            Watch Instagram for the next one.{" "}
            <a href={site.instagramUrl} target="_blank" rel="noreferrer" className="text-sun hover:underline">
              Follow {site.instagramHandle}
              <NewTabNote />
            </a>
            , or{" "}
            <Link href="/request?type=community-event" className="text-sun hover:underline">
              request a date for your group
            </Link>
            .
          </>
        )}
      </SectionHeader>
      {upcoming.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {upcoming.map((item) => (
            <article key={item.id} className="rounded-2xl border border-white/10 bg-card p-6">
              <h3 className="type-h3 text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-white">
                {item.eventDate}
                {item.location ? ` · ${item.location}` : ""}
              </p>
              <p className="mt-3 text-base leading-7 text-soft">{item.description}</p>
              {item.location ? (
                <Button href={mapsUrl(item.location)} external variant="link" className="mt-2 min-h-11">
                  Get directions
                </Button>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
    </Section>
  );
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
          Events run under an organizational or sponsorship agreement, not as individual bookings. Barber count, setup, scope, and barber price are agreed with {site.barber} before the date is held. Nails and chair massage are priced by the hour,{" "}
          <a href="#services" className="text-sun hover:underline">
            see event services
          </a>
          .
        </p>
      </PageHero>

      {/* Dates on the calendar lead the page; with none, the "posted soon" note stays lower down. */}
      {upcoming.length ? upcomingSection : null}

      <Section ruled>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeader eyebrow="Kinds of event days" title="One van, a lot of rooms." className="lg:sticky lg:top-28" />
          <RuledList items={eventTypes.map((item) => ({ title: item.name, body: item.summary, href: requestPath(item.id) }))} />
        </div>
      </Section>

      <Section ruled id="services">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeader eyebrow="Event services" title="Barber, nails, or a full spa day." className="lg:sticky lg:top-28">
            Pick the services when you send the request. The form works out how many nail techs the crowd needs and shows the estimate before you send it.
          </SectionHeader>
          <RuledList
            items={[
              { title: "Barber", body: `${barbers.map((item) => `${item.name}: ${item.skills.join(", ").toLowerCase()}`).join(". ")}. Barber time is quoted by ${site.barber}.` },
              { title: `Nails, ${formatDollars(nailRate.centsPerHour)} an hour per tech`, body: `Each tech does 3 to 4 services an hour. One to ${nailRate.maxTechs} techs, depending on the attendance and the crowd.` },
              { title: `Chair massage, ${formatDollars(massageRate.centsPerHour)} an hour`, body: `About ${massageRate.servicesPerHour} guests an hour. Add a massage table if the room has space.` },
              { title: "Request an event with these services", href: "/request?type=community-event" },
            ]}
          />
        </div>
      </Section>

      {upcoming.length ? null : upcomingSection}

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

      <CtaBand partnership />
    </>
  );
}
