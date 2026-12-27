import { GalleryMasonry } from "@/components/GalleryMasonry";
import { Button, Container, CtaBand, PageHero } from "@/components/ui";
import { getPublicCatalog } from "@/lib/cms";
import { site } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Mike Webb Jr. haircut gallery",
  "Haircuts by Philadelphia barber Mike Webb Jr. of Philly Fades Buzz Boxx, plus posts from Instagram. Fades, beards, the van, and community cuts.",
  "/gallery",
);

export default async function GalleryPage() {
  const catalog = await getPublicCatalog();
  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title="The chair and the van."
        actions={
          <>
            <Button href="/book">Book a visit</Button>
            <Button href={site.instagramUrl} external variant="ghost">
              Follow {site.instagramHandle} on Instagram
            </Button>
          </>
        }
      >
        Portfolio cuts from Mike Webb Jr., mixed with posts from Instagram. Tap a post to open it.
      </PageHero>
      <section className="pb-16 md:pb-28">
        <Container>
          <GalleryMasonry photos={catalog.gallery} />
        </Container>
      </section>
      <CtaBand />
    </>
  );
}
