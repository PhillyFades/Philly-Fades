import { createHmac, timingSafeEqual } from "crypto";
import type Stripe from "stripe";
import { site, siteUrl } from "../content/site";
import { stripeClient } from "./billing";

/**
 * Home-visit billing. A visit has no fixed price, so the client saves a card
 * through Stripe when they book (nothing is charged), and the desk charges the
 * confirmed total from the admin after the visit.
 */

export const cardTerms = `Your card is saved, not charged. Home visits start at $100 and Mike confirms the total with you before the visit; the card is charged that total after the visit. ${site.cancellation}`;

export type CardDetails = { paymentMethodId: string; brand: string; last4: string; exp: string };

function linkSecret() {
  return (process.env.ADMIN_DEVICE_SECRET || process.env.STRIPE_WEBHOOK_SECRET || "").trim();
}

/** Stable token for the client's "add a card" link, so the desk can text it. */
export function cardLinkToken(bookingId: string) {
  const secret = linkSecret();
  if (!secret) return "";
  return createHmac("sha256", secret).update(`card-link:${bookingId}`).digest("base64url").slice(0, 32);
}

export function validCardLinkToken(bookingId: string, token: string) {
  const expected = cardLinkToken(bookingId);
  if (!expected || token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

export function cardLinkUrl(bookingId: string) {
  const token = cardLinkToken(bookingId);
  return token ? `${siteUrl()}/pay/${bookingId}?t=${token}` : "";
}

function cardFromPaymentMethod(method: Stripe.PaymentMethod | null | undefined): CardDetails | null {
  if (!method) return null;
  const card = method.card;
  return {
    paymentMethodId: method.id,
    brand: card?.brand ?? method.type,
    last4: card?.last4 ?? "",
    exp: card ? `${String(card.exp_month).padStart(2, "0")}/${String(card.exp_year).slice(-2)}` : "",
  };
}

export function cardText(brand: string | null | undefined, last4: string | null | undefined) {
  if (!brand && !last4) return "";
  const name = brand ? brand.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase()) : "Card";
  return last4 ? `${name} ending ${last4}` : name;
}

/**
 * Opens a Stripe page where the client saves a card for one visit. Creates or
 * reuses the Stripe customer saved on the booking.
 */
export async function startCardSetup(booking: {
  id: string;
  client_name: string;
  client_email?: string | null;
  client_phone?: string | null;
  stripe_customer_id?: string | null;
}) {
  const stripe = stripeClient();
  if (!stripe) return { url: null as string | null, customerId: null as string | null, error: "Card billing is not connected." };
  let customerId = booking.stripe_customer_id || null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      name: booking.client_name || undefined,
      email: booking.client_email || undefined,
      phone: booking.client_phone || undefined,
      metadata: { booking_id: booking.id },
    });
    customerId = customer.id;
  }
  const origin = siteUrl();
  const session = await stripe.checkout.sessions.create({
    mode: "setup",
    currency: "usd",
    customer: customerId,
    allowed_payment_method_types: ["card"],
    client_reference_id: booking.id,
    success_url: `${origin}/card-saved`,
    cancel_url: `${origin}/card-saved?cancelled=1`,
    custom_text: { submit: { message: cardTerms.slice(0, 1200) } },
    setup_intent_data: {
      description: "Home visit card on file",
      metadata: { booking_id: booking.id },
    },
    metadata: { booking_id: booking.id, kind: "visit_card" },
  });
  return { url: session.url, customerId, error: "" };
}

/** Reads the card a completed setup session saved. */
export async function cardFromSetupSession(session: Stripe.Checkout.Session) {
  const stripe = stripeClient();
  if (!stripe || !session.setup_intent) return null;
  const intent = typeof session.setup_intent === "string"
    ? await stripe.setupIntents.retrieve(session.setup_intent, { expand: ["payment_method"] })
    : session.setup_intent;
  const method = intent.payment_method;
  if (!method) return null;
  if (typeof method === "string") return cardFromPaymentMethod(await stripe.paymentMethods.retrieve(method));
  return cardFromPaymentMethod(method);
}

export function paymentStatusLabel(status: string | null | undefined, method: string | null | undefined) {
  switch (status) {
    case "paid":
      return "Paid";
    case "charging":
      return "Charge in progress";
    case "card_on_file":
      return "Card on file, not charged yet";
    case "failed":
      return "Charge failed";
    case "refunded":
      return "Refunded";
    case "partially_refunded":
      return "Partly refunded";
    default:
      if (method === "membership") return "Covered by care plan";
      if (method === "invoice") return "Invoice";
      if (method === "voucher") return "Voucher";
      if (method === "sponsor") return "Sponsor";
      return "No card on file yet";
  }
}
