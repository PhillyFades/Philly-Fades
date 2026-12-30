import { Button, CtaBand, PageHero, Photo, Section, SectionHeader, NewTabNote } from "@/components/ui";
import { barberLicenseLabel, licenses } from "@/content/compliance";
import { site } from "@/content/site";
import { copyOf, getPublicCatalog } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "About Mike Webb Jr.",
  "Meet Mike Webb Jr., the Pennsylvania licensed barber behind Philly Fades Buzz Boxx, a homebound and medically necessary barber service in Philadelphia.",
  "/about",
);

// The PA Department of State page that links to the public license lookup (PALS).
const licenseLookupUrl = "https://www.pa.gov/services/dos/verify-a-professional-or-occupational-license";

const facts = [
  { label: "License", value: `PA barber #${barberLicenseLabel()}` },
  { label: "Service area", value: site.serviceArea },
  { label: "Host shop", value: `${site.dispatchShop}, North Broad Street` },
];

export default async function AboutPage() {
  const catalog = await getPublicCatalog();
  return (
    <>
      <PageHero
        eyebrow="About"
        title="Mike Webb Jr., Pennsylvania licensed barber."
        actions={
          <>
            <Button href="/book">Book a visit</Button>
            <Button href="/gallery" variant="ghost">
              See his work
            </Button>
          </>
        }
      >
        {copyOf(catalog, "about.intro")}
      </PageHero>

      <Section ruled>
        <div className="grid items-start gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Photo
            src="/images/mike-webb.webp"
            alt="Mike Webb Jr. cutting hair in black gloves, Philly Fades cape in the frame."
            className="aspect-[3/4]"
            sizes="(min-width: 1024px) 400px, 100vw"
          />
          <div>
            <SectionHeader title="The barber">
              <div className="space-y-5">
                <p>
                  Mike Webb Jr. is the owner and the only barber featured here. He cuts every texture. Out-of-shop visits are reserved for clients who cannot get to a barbershop because of illness, disability, injury, sensory needs, or mobility limits, plus partnership days arranged with organizations.
                </p>
                <p>
                  The mission is a welcoming cut from ages 2 to 99+, seven days by request, including senior communities and local support programs. The vision, carried through BuzzitForward and{" "}
                  <a className="text-sun hover:underline" href={site.communityCareCutsUrl} target="_blank" rel="noreferrer">
                    Community Care Cuts
                    <NewTabNote />
                  </a>
                  , is that looking cared for should not depend on cash on hand or a ride to the shop.
                </p>
              </div>
            </SectionHeader>
            <dl className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
              {facts.map((fact) => (
                <div key={fact.label} className="bg-ink/85 p-5">
                  <dt className="eyebrow">{fact.label}</dt>
                  <dd className="mt-2 text-base leading-6 text-white">{fact.value}</dd>
                  {fact.label === "License" && licenses.barber ? (
                    <dd className="mt-1 text-sm">
                      <a className="inline-flex min-h-11 items-center text-sun hover:underline" href={licenseLookupUrl} target="_blank" rel="noreferrer">
                        Verify with the state
                        <NewTabNote />
                      </a>
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Section>

      <Section ruled>
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
          <SectionHeader eyebrow="Host shop" title={`A public-private partnership with ${site.dispatchShop}.`}>
            Services are dispatched from {site.dispatchShop}, owned by {site.dispatchOwner}, at {site.dispatchAddress}. The shop sits in ZIP 19121, on the North Broad Street corridor Mike’s work is rooted in. It is wheelchair accessible, and anyone who can travel to a shop should book an ADA-friendly chair there. Individual visits happen where the client lives or is cared for. The van is for partnership and community days.
          </SectionHeader>
          {/* The address and both shop links in one card, so the desktop column is not left empty. */}
          <div className="panel rounded-2xl border border-white/10 p-6 md:p-8">
            <p className="eyebrow">{site.dispatchShop}</p>
            <address className="mt-3 whitespace-pre-line text-base not-italic leading-7 text-white">{site.dispatchAddress.replace(", ", "\n")}</address>
            <p className="mt-1 text-sm leading-6 text-muted">Wheelchair accessible</p>
            <div className="mt-6 flex flex-col items-start gap-3">
              <Button href={site.inShopUrl} external variant="ghost">
                {site.inShopLabel}
              </Button>
              <Button href={site.dispatchMapUrl} external variant="ghost">
                Directions to the shop
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
