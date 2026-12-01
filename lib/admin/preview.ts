import { copyFallbacks } from "@/lib/cms";
import { gallery } from "@/content/gallery";
import { pastEvents } from "@/content/events";
import { memberships } from "@/content/pricing";
import { site } from "@/content/site";

export const previewPlans = memberships.map((tier, index) => ({
  id: tier.id,
  name: tier.name,
  price_cents: tier.priceMonthlyCents,
  cadence: "monthly",
  cuts: tier.cuts,
  summary: tier.summary,
  features: [...tier.perks],
  active: true,
  sort_order: index,
  featured: Boolean(tier.featured),
  stripe_price_id: "",
}));

export const previewEvents = pastEvents.map((item, index) => ({
  id: `ev1000000-0000-4000-8000-00000000000${index + 1}`,
  title: item.title,
  event_date: item.when,
  location: index === 1 ? "Triangle Village, 3701 Brown St, Philadelphia" : "",
  description: item.detail,
  instagram_url: item.url,
  image_url: "",
  kind: "past",
  published: true,
  sort_order: index,
}));

export const previewGallery = gallery.map((photo, index) => ({
  id: `g1000000-0000-4000-8000-00000000000${index + 1}`,
  image_url: photo.src,
  alt: photo.alt,
  instagram_url: "",
  width: photo.width,
  height: photo.height,
  published: true,
  sort_order: index,
}));

export const previewCopy = Object.entries(copyFallbacks).map(([key, value]) => ({
  key,
  label: key,
  value,
}));

export const previewSettings = {
  id: 1,
  phone: "",
  email: "",
  instagram_url: site.instagramUrl,
  instagram_handle: site.instagramHandle,
  in_shop_url: site.inShopUrl,
  in_shop_label: site.inShopLabel,
  house_call_fee_cents: null as number | null,
  stripe_house_call_price_id: "",
};
