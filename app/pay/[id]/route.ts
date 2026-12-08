import { siteUrl } from "@/content/site";
import { getSupabaseAdmin } from "@/lib/supabase";
import { startCardSetup, validCardLinkToken } from "@/lib/visit-billing";

// The "add a card" link the desk texts to a client. Each open makes a fresh Stripe page, since those expire.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = new URL(request.url).searchParams.get("t") || "";
  const supabase = getSupabaseAdmin();
  if (!validCardLinkToken(id, token) || !supabase) return new Response("This card link is not valid.", { status: 404 });
  const { data: booking } = await supabase.from("bookings").select("id, client_name, client_email, client_phone, stripe_customer_id, status").eq("id", id).maybeSingle();
  if (!booking || booking.status === "cancelled") return new Response("This visit is no longer open.", { status: 404 });
  try {
    const setup = await startCardSetup(booking);
    if (!setup.url) return new Response(setup.error, { status: 503 });
    if (setup.customerId !== booking.stripe_customer_id) {
      await supabase.from("bookings").update({ stripe_customer_id: setup.customerId }).eq("id", id);
    }
    return Response.redirect(setup.url, 303);
  } catch (error) {
    console.error("Card link failed", error instanceof Error ? error.message : error);
    return Response.redirect(`${siteUrl()}/card-saved?cancelled=1`, 303);
  }
}
