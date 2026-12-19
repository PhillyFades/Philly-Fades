"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { InstagramEmbed, instagramEmbedSrc } from "@/components/InstagramEmbed";
import { gallery as fallbackGallery } from "@/content/gallery";
import { buzzBoxxInstagramPosts } from "@/src/data/instagram";

type Photo = { src: string; alt: string; width: number; height: number; instagramUrl?: string };

type Cell =
  | { key: string; kind: "post"; url: string; caption: string }
  | { key: string; kind: "photo"; src: string; alt: string; width: number; height: number };

function postKey(url: string) {
  return url.replace(/\/+$/, "").split("?")[0].toLowerCase();
}

export function GalleryMasonry({
  photos = fallbackGallery.map((photo) => ({ ...photo, instagramUrl: "" })),
}: {
  photos?: Photo[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Extract<Cell, { kind: "photo" }> | null>(null);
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

  const items: Cell[] = [];
  const count = Math.max(posts.length, pictures.length);
  for (let index = 0; index < count; index += 1) {
    if (posts[index]) items.push(posts[index]);
    if (pictures[index]) items.push(pictures[index]);
  }

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {items.map((item) => {
          if (item.kind === "post") {
            return (
              <div key={item.key} className="mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-ink">
                <InstagramEmbed url={item.url} caption={item.caption} />
              </div>
            );
          }
          return (
            <div key={item.key} className="mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-white/10 bg-card">
              <button
                type="button"
                aria-label={`Open photo: ${item.alt}`}
                className="relative block aspect-[3/4] w-full cursor-zoom-in"
                onClick={() => {
                  setOpen(item);
                  dialog.current?.showModal();
                }}
              >
                {item.src.startsWith("/") ? (
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.src} alt={item.alt} className="h-full w-full object-cover" />
                )}
              </button>
            </div>
          );
        })}
      </div>
      {/* Native dialog: Escape, the backdrop and Close all close it, and focus returns to the photo. */}
      <dialog
        ref={dialog}
        aria-label={open?.alt ?? "Photo"}
        onClose={() => setOpen(null)}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(92vw,56rem)] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-[rgb(0_0_0/0.88)]"
      >
        {open ? (
          <figure className="grid gap-3">
            {open.src.startsWith("/") ? (
              <Image src={open.src} alt={open.alt} width={open.width} height={open.height} sizes="(min-width: 1024px) 56rem, 92vw" className="h-auto max-h-[78vh] w-full rounded-2xl object-contain" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={open.src} alt={open.alt} className="h-auto max-h-[78vh] w-full rounded-2xl object-contain" />
            )}
            <figcaption className="flex items-start justify-between gap-4 text-sm text-soft">
              <span>{open.alt}</span>
              <button type="button" onClick={() => dialog.current?.close()} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-white/20 px-4 font-medium text-white hover:border-sun">
                Close
              </button>
            </figcaption>
          </figure>
        ) : null}
      </dialog>
    </>
  );
}
