import { Footer } from "@/components/Footer";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Actions, Button, Container } from "@/components/ui";
import { nav, site } from "@/content/site";
import { getPublicCatalog } from "@/lib/cms";

export const metadata = { title: "Page not found" };

// Unmatched URLs land here outside the (site) layout. Next ships this file with every route, so it uses the server Footer and a logo link, not the client Header.
export default async function NotFound() {
  const catalog = await getPublicCatalog();
  return (
    <>
      <div aria-hidden className="site-backdrop" />
      <Container className="pt-6">
        <Link href="/" aria-label="Philly Fades home" className="inline-block">
          <Logo priority className="h-12 w-[5rem] sm:h-14 sm:w-[5.75rem]" />
        </Link>
      </Container>
      <main id="main">
        <Container className="pb-24 pt-16 md:pt-24">
          <p className="eyebrow">Page not found</p>
          <h1 className="type-h1 mt-5 text-white">That page is not here.</h1>
          <p className="type-lead mt-6 max-w-lg">
            The link may be old. Start from the home page, book a visit, or call Mike at{" "}
            <a href={site.phoneHref} className="whitespace-nowrap text-sun underline">
              {site.phone}
            </a>
            .
          </p>
          <Actions className="mt-9">
            <Button href="/">Back home</Button>
            <Button href="/book" variant="ghost">
              Book a visit
            </Button>
          </Actions>
          {/* The header is not on this page, so the main sections are listed here. */}
          <nav aria-label="Main pages" className="mt-10">
            <p className="text-sm text-muted">Or go to</p>
            <ul className="mt-2 flex flex-wrap gap-x-6">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-11 items-center text-white hover:text-sun">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </main>
      <Footer settings={catalog.settings} />
    </>
  );
}
