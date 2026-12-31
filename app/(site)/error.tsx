"use client";

import { Actions, Button, Container } from "@/components/ui";
import { site } from "@/content/site";

// Inside the site layout, so it keeps the header (hence the hero top padding) and footer, and gives a way forward when a page fails to load.
export default function SiteError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Container className="pb-24 pt-32 md:pt-44">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="type-h1 mt-5 text-white">This page did not load.</h1>
      <p className="type-lead mt-6 max-w-lg">
        Try again in a moment. To book now, call or text Mike at{" "}
        <a href={site.phoneHref} className="whitespace-nowrap text-sun underline">
          {site.phone}
        </a>
        .
      </p>
      <Actions className="mt-9">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-sun px-6 text-[0.95rem] font-semibold leading-none tracking-tight text-ink hover:bg-[#ffd633]"
        >
          Try again
        </button>
        <Button href="/" variant="ghost">
          Back home
        </Button>
      </Actions>
    </Container>
  );
}
