import Link from "next/link";
import { PageHeading } from "@/components/admin/ui";
import { adminPath } from "@/lib/admin/path";

const sections = [
  ["Plans", "/content/plans", "Names, prices, features, and which plans are on the site."],
  ["Events", "/content/events", "Past and upcoming days, with an Instagram link and image."],
  ["Gallery", "/content/gallery", "Upload a photo, or paste an image or Instagram link."],
  ["Copy", "/content/copy", "Hero lines and the intros on home, about, programs, and events."],
  ["Settings", "/content/settings", "Phone, email, social links, the in-shop chair, and the home-visit fee."],
];

export default function ContentPage() {
  return (
    <>
      <PageHeading title="Content" lede="Pick one area. A save publishes to the public site right away. If a save fails, the site keeps showing what it has now." />
      <div className="grid gap-3 md:grid-cols-2">
        {sections.map(([title, href, body]) => (
          <Link key={href} href={adminPath(href)} className="rounded-xl border border-line bg-card p-4 hover:border-gold">
            <h2 className="font-display text-2xl leading-none">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
