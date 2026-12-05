import Link from "next/link";
import { PageHeading } from "@/components/admin/ui";
import { adminPath } from "@/lib/admin/path";

const sections = [
  ["Plans", "/content/plans", "Names, prices, features, and which plans are on the site."],
  ["Events", "/content/events", "Past and upcoming days, with an Instagram link and image."],
  ["Gallery", "/content/gallery", "Upload to site-media, or paste an image or Instagram URL."],
  ["Copy", "/content/copy", "Hero lines and the intros on home, about, programs, and events."],
  ["Settings", "/content/settings", "Phone, email, social links, the in-shop appointment, and the house-call fee."],
];

export default function ContentPage() {
  return (
    <>
      <PageHeading title="Content" lede="Pick one area. A save publishes to the public site. If a table is missing, the site keeps the current copy." />
      <div className="grid gap-3 md:grid-cols-2">
        {sections.map(([title, href, body]) => (
          <Link key={href} href={adminPath(href)} className="rounded-xl border border-[#e4dfd6] bg-white p-4 hover:border-[#1c1915]">
            <h2 className="font-display text-2xl leading-none">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-[#6b645c]">{body}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
