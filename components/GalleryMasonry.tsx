"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { InstagramEmbed, instagramEmbedSrc } from "@/components/InstagramEmbed";
import { gallery as fallbackGallery } from "@/content/gallery";
import { Button } from "@/components/ui";
import { pairPhotos } from "@/lib/gallery-order";
import { buzzBoxxInstagramPosts } from "@/src/data/instagram";

type Photo = { src: string; alt: string; width: number; height: number; instagramUrl?: string };

type Cell =
  | { key: string; kind: "post"; url: string; caption: string }
  | { key: string; kind: "photo"; src: string; alt: string; width: number; height: number };

const lightboxButton =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/20 px-4 font-medium text-white hover:border-sun";

function postKey(url: string) {
  return url.replace(/\/+$/, "").split("?")[0].toLowerCase();
}

export function GalleryMasonry({
  photos = fallbackGallery.map((photo) => ({ ...photo, instagramUrl: "" })),
}: {
  photos?: Photo[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const seen = new Set<string>();
  const posts: Cell[] = [];

  const addPost = (url: string, caption: string) => {
    if (!instagramEmbedSrc(url)) return;
    const key = postKey(url);
    if (seen.has(key)) return;
    seen.add(key);
    posts.push({ key, kind: "post", url, caption });
  };

  for (const photo of photos) {
    const fromField = photo.instagramUrl?.trim() ?? "";
    const fromSrc = instagramEmbedSrc(photo.src) ? photo.src : "";
    addPost(fromField || fromSrc, photo.alt);
  }
  for (const url of buzzBoxxInstagramPosts) addPost(url, "From Instagram");

  const pictures: Cell[] = photos
    .filter((photo) => photo.src && !instagramEmbedSrc(photo.src) && !instagramEmbedSrc(photo.instagramUrl ?? ""))
    .map((photo) => ({ key: photo.src, kind: "photo", src: photo.src, alt: photo.alt, width: photo.width, height: photo.height }));

  // Posts past the last photo pair would stack full-width on phones, so they wait behind "Show more".
  const [allPosts, setAllPosts] = useState(false);
  const pairedPosts = Math.max(3, Math.ceil(pictures.length / 2) + 1);
  const hiddenPosts = allPosts ? 0 : Math.max(0, posts.length - pairedPosts);
  const items = pairPhotos(posts.slice(0, posts.length - hiddenPosts), pictures);
  const shots = items.filter((item): item is Extract<Cell, { kind: "photo" }> => item.kind === "photo");
  const open = at === null ? null : shots[at];
  const step = (by: number) => setAt((i) => (i === null ? i : (i + by + shots.length) % shots.length));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:block sm:columns-2 sm:gap-4 lg:columns-3">
        {items.map((item) => {
          if (item.kind === "post") {
            return (
              <div key={item.key} className="col-span-2 break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-ink sm:mb-4">
                <InstagramEmbed url={item.url} caption={item.caption} />
              </div>
            );
          }
          return (
            <div key={item.key} className="break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-card sm:mb-4">
              <button
                type="button"
                aria-label={`Open photo: ${item.alt}`}
                className="relative block aspect-[3/4] w-full cursor-zoom-in"
                onClick={() => {
                  setAt(shots.indexOf(item));
                  dialog.current?.showModal();
                }}
              >
                {item.src.startsWith("/") ? (
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1152px) 370px, (min-width: 1024px) 33vw, 50vw"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.src} alt={item.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                )}
              </button>
            </div>
          );
        })}
      </div>
      {hiddenPosts ? (
        <div className="mt-8 flex justify-center">
          <button type="button" onClick={() => setAllPosts(true)} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-6 font-semibold text-white hover:border-sun">
            Show {hiddenPosts} more Instagram {hiddenPosts === 1 ? "post" : "posts"}
          </button>
        </div>
      ) : null}
      {/* Native dialog: Escape, the backdrop and Close all close it, and focus returns to the photo. */}
      <dialog
        ref={dialog}
        aria-label={open?.alt ?? "Photo"}
        onClose={() => setAt(null)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") step(-1);
          if (event.key === "ArrowRight") step(1);
        }}
        // Close on a backdrop click, and on a link click: the page is kept hidden after navigation, and an open modal would cover the next page.
        onClick={(event) => (event.target === event.currentTarget || (event.target as Element).closest("a")) && dialog.current?.close()}
        className="m-auto w-[min(92vw,56rem)] max-w-none overflow-visible bg-transparent p-0 outline-none backdrop:bg-[rgb(0_0_0/0.88)]"
      >
        {open ? (
          // A sideways swipe of 50px or more on phones moves to the next or previous photo.
          <figure
            className="grid gap-3"
            onTouchStart={(event) => (touchX.current = event.touches[0].clientX)}
            onTouchEnd={(event) => {
              const dx = event.changedTouches[0].clientX - (touchX.current ?? event.changedTouches[0].clientX);
              touchX.current = null;
              if (shots.length > 1 && Math.abs(dx) >= 50) step(dx < 0 ? 1 : -1);
            }}
          >
            {open.src.startsWith("/") ? (
              <Image src={open.src} alt={open.alt} width={open.width} height={open.height} sizes="(min-width: 1024px) 56rem, 92vw" className="h-auto max-h-[78vh] w-full rounded-2xl object-contain" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={open.src} alt={open.alt} className="h-auto max-h-[78vh] w-full rounded-2xl object-contain" />
            )}
            <figcaption className="flex flex-col gap-3 text-sm text-soft sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <span>
                {open.alt}
                <span className="block text-muted">
                  {at! + 1} of {shots.length}
                </span>
              </span>
              <span className="flex shrink-0 flex-wrap gap-2">
                {/* Someone looking at a cut up close is ready to book one. */}
                <Button href="/book" className="min-h-11 px-4">
                  Book a visit
                </Button>
                {shots.length > 1 ? (
                  <>
                    <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={lightboxButton}>
                      ←
                    </button>
                    <button type="button" onClick={() => step(1)} aria-label="Next photo" className={lightboxButton}>
                      →
                    </button>
                  </>
                ) : null}
                <button type="button" onClick={() => dialog.current?.close()} className={lightboxButton}>
                  Close
                </button>
              </span>
            </figcaption>
          </figure>
        ) : null}
      </dialog>
    </>
  );
}
