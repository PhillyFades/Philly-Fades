import { GalleryMasonry } from "@/components/GalleryMasonry";
import { Button, Container, Gold, PageHero } from "@/components/ui";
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
      <PageHero eyebrow="Gallery" title={<>The chair and the <Gold>van</Gold>.</>}>
        Portfolio cuts from Mike Webb Jr., mixed with posts from Instagram. Tap a post to open it.
      </PageHero>
      <section className="py-16">
        <Container>
          <div className="mb-8">
            <Button href={site.instagramUrl} external>
              Follow {site.instagramHandle} on Instagram
            </Button>
          </div>
          <GalleryMasonry photos={catalog.gallery} />
        </Container>
      </section>
    </>
  );
}
