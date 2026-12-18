import Stripe from "stripe";
import { siteUrl } from "../content/site";
import { findMembership, formatDollars, memberships } from "../content/pricing";
import { updateRow } from "./connect";
import { getSupabaseAdmin } from "./supabase";
import { cardFromSetupSession } from "./visit-billing";

export const TERMS_VERSION = "2026-12-06";
const API_VERSION = "2026-11-18.endive";

export function renewalTerms(plan: { name: string; priceMonthlyCents: number; cuts: string }) {
  const price = formatDollars(plan.priceMonthlyCents);
  return `${plan.name} is ${price} every month until you cancel. That month includes ${plan.cuts}. The first charge happens on the Stripe page, then the same amount renews each month. Cancel on the billing page before the next charge and later months stop. A month already paid is not refunded automatically. If the first visit cannot be scheduled, cancel and ask Mike for that month back. Unused cuts carry over to later months while the plan is active. A member visit cancelled inside 24 hours is charged half the booking total, and a no-show is charged the full booking price.`;
}

export function stripeClient(env: Record<string, string | undefined> = process.env) {
  const key = env.STRIPE_RESTRICTED_KEY?.trim() || env.STRIPE_SECRET_KEY?.trim() || "";
  if (!key) return null;
  return new Stripe(key, { apiVersion: API_VERSION });
}

export function stripeReady(env: Record<string, string | undefined> = process.env) {
  return Boolean(stripeClient(env) && env.STRIPE_WEBHOOK_SECRET?.trim());
}

function integrationId() {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let index = 0; index < 8; index += 1) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `buzzboxx_membership_${suffix}`;
}

/** Only the newest link for a care plan can be paid, so one plan never starts two monthly subscriptions. */
export async function expireOpenCheckouts(
  stripe: { checkout: { sessions: Pick<Stripe.Checkout.SessionResource, "list" | "expire"> } },
  membershipId: string,
  now = Date.now(),
) {
  // Checkout links last 24 hours, so older sessions are already expired.
  const sessions = stripe.checkout.sessions.list({ status: "open", created: { gte: Math.floor(now / 1000) - 86400 }, limit: 100 });
  for await (const session of sessions) {
    if (session.client_reference_id === membershipId) await stripe.checkout.sessions.expire(session.id);
  }
}

export async function startMembershipCheckout(input: {
  membershipId: string;
  planId: string;
  email: string;
  name: string;
  amountCents: number;
  consent: boolean;
}) {
  const plan = findMembership(input.planId);
  if (!plan || !input.consent || plan.priceMonthlyCents !== input.amountCents) return null;
  const stripe = stripeClient();
  if (!stripe) return null;
  const lookupKey = `membership_${plan.id}_monthly_${plan.priceMonthlyCents}`;
  const existing = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  let priceId = existing.data[0]?.id;
  if (!priceId) {
    const product = await stripe.products.create({
      name: `${plan.name} membership`,
      description: plan.cuts,
      metadata: { plan_id: plan.id },
    });
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: plan.priceMonthlyCents,
      currency: "usd",
      recurring: { interval: "month" },
      lookup_key: lookupKey,
      transfer_lookup_key: true,
      metadata: { plan_id: plan.id },
    });
    priceId = price.id;
  }
  await expireOpenCheckouts(stripe, input.membershipId);
  const origin = siteUrl();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: input.email,
    client_reference_id: input.membershipId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/memberships/confirmed?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/memberships/billing?checkout=cancelled`,
    integration_identifier: integrationId(),
    custom_text: { submit: { message: renewalTerms(plan).slice(0, 1200) } },
    subscription_data: {
      description: `${plan.name}, billed monthly until cancelled`,
      metadata: { membership_id: input.membershipId, terms_version: TERMS_VERSION, plan_id: plan.id },
    },
    metadata: { membership_id: input.membershipId, terms_version: TERMS_VERSION },
  });
  return session.url;
}

/**
 * A one-time Stripe payment link for an event quote. It can be paid once, and any
 * earlier link for the same request is switched off so nobody pays twice.
 */
export async function createEventPaymentLink(input: { inquiryId: string; amountCents: number; name: string; previousLinkId?: string | null }) {
  const stripe = stripeClient();
  if (!stripe) return null;
  if (input.previousLinkId) {
    await stripe.paymentLinks.update(input.previousLinkId, { active: false }).catch((error) => {
      console.error("Old event payment link stayed active", error instanceof Error ? error.message : error);
    });
  }
  const link = await stripe.paymentLinks.create({
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: input.amountCents, product_data: { name: input.name } } }],
    restrictions: { completed_sessions: { limit: 1 } },
    metadata: { event_inquiry_id: input.inquiryId },
    payment_intent_data: { metadata: { event_inquiry_id: input.inquiryId } },
    after_completion: { type: "hosted_confirmation", hosted_confirmation: { custom_message: "Thank you. Mike will be in touch to confirm the event details." } },
  });
  return { id: link.id, url: link.url };
}

export function statusForSubscription(status: string) {
  if (status === "active" || status === "trialing") return "active";
  if (status === "past_due" || status === "unpaid" || status === "paused") return "paused";
  if (status === "canceled" || status === "incomplete_expired") return "cancelled";
  return "pending_payment";
}

function idOf(value: unknown) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id;
  return null;
}

async function rememberEvent(event: Stripe.Event) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { supabase: null, duplicate: false };
  const { error } = await supabase.from("stripe_events").insert({ id: event.id, type: event.type });
  if (!error) return { supabase, duplicate: false };
  if (/duplicate key|already exists/i.test(error.message)) return { supabase, duplicate: true };
  if (/does not exist|schema cache|could not find the table/i.test(error.message)) return { supabase, duplicate: false };
  console.error("Stripe event log failed", error.message);
  return { supabase, duplicate: false };
}

async function membershipIdFor(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, hints: {
  membershipId?: string | null;
  subscriptionId?: string | null;
  customerId?: string | null;
}) {
  if (hints.subscriptionId) {
    const { data } = await supabase.from("membership_signups").select("id").eq("stripe_subscription_id", hints.subscriptionId).maybeSingle();
    if (data?.id) return data.id as string;
  }
  if (hints.customerId) {
    const { data } = await supabase.from("membership_signups").select("id").eq("stripe_customer_id", hints.customerId).limit(1).maybeSingle();
    if (data?.id) return data.id as string;
  }
  return hints.membershipId || null;
}

// A webhook write that fails throws, so applyStripeEvent answers 500 and Stripe sends the event again.
async function savedOrThrow(write: Promise<{ ok: true } | { ok: false; error: string }>) {
  const saved = await write;
  if (!saved.ok) throw new Error(`Stripe event not saved: ${saved.error}`);
}

async function saveMembership(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, id: string, patch: Record<string, unknown>) {
  await savedOrThrow(updateRow(supabase, "membership_signups", id, patch));
}

export async function applyStripeEvent(event: Stripe.Event) {
  const noted = await rememberEvent(event);
  if (!noted.supabase) return { status: 503, body: "Billing storage is not configured." };
  if (noted.duplicate) return { status: 200, body: "Already recorded." };
  const supabase = noted.supabase;
  try {
    return await processStripeEvent(supabase, event);
  } catch (error) {
    // Forget the event so Stripe's retry is processed instead of skipped as a duplicate.
    await supabase.from("stripe_events").delete().eq("id", event.id);
    console.error("Stripe event failed", event.type, error instanceof Error ? error.message : error);
    return { status: 500, body: "Event failed; Stripe will retry." };
  }
}

async function processStripeEvent(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, event: Stripe.Event) {
  const stripe = stripeClient();

  if (event.type === "checkout.session.completed" && (event.data.object as Stripe.Checkout.Session).mode === "setup") {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = session.metadata?.booking_id || session.client_reference_id;
    const card = bookingId ? await cardFromSetupSession(session) : null;
    if (bookingId && card) {
      const { data: booking } = await supabase.from("bookings").select("status").eq("id", bookingId).maybeSingle();
      await savedOrThrow(updateRow(supabase, "bookings", bookingId, {
        stripe_customer_id: idOf(session.customer),
        stripe_payment_method_id: card.paymentMethodId,
        card_brand: card.brand,
        card_last4: card.last4,
        card_exp: card.exp,
        card_saved_at: new Date().toISOString(),
        payment_status: "card_on_file",
        ...(booking?.status === "pending_payment" ? { status: "requested" } : {}),
      }));
    }
    return { status: 200, body: "Card recorded." };
  }

  if (event.type === "payment_intent.succeeded" || event.type === "payment_intent.payment_failed") {
    const intent = event.data.object as Stripe.PaymentIntent;
    const bookingId = intent.metadata?.booking_id;
    const inquiryId = intent.metadata?.event_inquiry_id;
    if (inquiryId && event.type === "payment_intent.succeeded") {
      await savedOrThrow(updateRow(supabase, "event_inquiries", inquiryId, { amount_paid_cents: intent.amount_received, paid_at: new Date().toISOString(), status: "confirmed" }));
    }
    if (bookingId) {
      const paid = event.type === "payment_intent.succeeded";
      if (paid) {
        await savedOrThrow(updateRow(supabase, "bookings", bookingId, { payment_status: "paid", stripe_payment_intent_id: intent.id, amount_paid_cents: intent.amount_received, paid_at: new Date().toISOString(), payment_error: null }));
      } else {
        // A late decline from an earlier attempt must not undo a later successful charge.
        await supabase.from("bookings")
          .update({ payment_status: "failed", stripe_payment_intent_id: intent.id, payment_error: intent.last_payment_error?.message ?? "The card was declined." })
          .eq("id", bookingId)
          .neq("payment_status", "paid");
      }
    }
    return { status: 200, body: "Visit payment recorded." };
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded" || event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const membershipId = session.client_reference_id || session.metadata?.membership_id || null;
    const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
    const failed = event.type === "checkout.session.async_payment_failed";
    if (membershipId) {
      await saveMembership(supabase, membershipId, {
        stripe_customer_id: idOf(session.customer),
        stripe_subscription_id: idOf(session.subscription),
        status: failed ? "pending_payment" : paid ? "active" : "pending_payment",
      });
    }
    return { status: 200, body: "Checkout recorded." };
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted" || event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
    const object = event.data.object as Stripe.Subscription | Stripe.Invoice;
    const subscriptionId = event.type.startsWith("invoice")
      ? idOf((object as Stripe.Invoice).parent?.subscription_details?.subscription)
      : object.id;
    const customerId = idOf(object.customer);
    const membershipId = await membershipIdFor(supabase, {
      membershipId: event.type.startsWith("invoice")
        ? (object as Stripe.Invoice).parent?.subscription_details?.metadata?.membership_id
        : object.metadata?.membership_id,
      subscriptionId,
      customerId,
    });
    if (!membershipId) return { status: 200, body: "No matching membership." };
    const subscriptionStatus = event.type === "invoice.payment_failed"
      ? "past_due"
      : event.type === "invoice.paid"
        ? "active"
        : (object as Stripe.Subscription).status;
    await saveMembership(supabase, membershipId, {
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      status: event.type === "customer.subscription.deleted" ? "cancelled" : statusForSubscription(subscriptionStatus),
    });
    return { status: 200, body: "Subscription recorded." };
  }

  if (event.type === "charge.dispute.created" || event.type === "radar.early_fraud_warning.created") {
    if (!stripe) return { status: 500, body: "Stripe is not configured." };
    const object = event.data.object as { charge?: unknown; customer?: unknown };
    const chargeId = idOf(object.charge);
    const charge = chargeId ? await stripe.charges.retrieve(chargeId) : null;
    const customerId = idOf(charge?.customer) || idOf(object.customer);
    const membershipId = await membershipIdFor(supabase, { customerId });
    if (membershipId) await saveMembership(supabase, membershipId, { status: "paused" });
    return { status: 200, body: "Risk hold recorded." };
  }

  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const intentId = idOf(charge.payment_intent);
    if (intentId) {
      await supabase.from("bookings")
        .update({ payment_status: charge.refunded ? "refunded" : "partially_refunded" })
        .eq("stripe_payment_intent_id", intentId);
    }
    return { status: 200, body: "Refund noted." };
  }
  return { status: 200, body: "Ignored." };
}

export async function handleStripeWebhook(payload: string, signature: string | null) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret || !signature) return { status: 400, body: "Webhook is not configured." };
  try {
    const event = stripe.webhooks.constructEvent(payload, signature, secret);
    return applyStripeEvent(event);
  } catch (error) {
    console.error("Stripe webhook rejected", error instanceof Error ? error.message : error);
    return { status: 400, body: "Invalid signature." };
  }
}

function digits(value: string) {
  return value.replace(/\D/g, "").slice(-10);
}

export async function portalForCustomer(customerId: string, returnUrl: string) {
  const stripe = stripeClient();
  if (!stripe) return { url: null, message: "Card billing is not connected." };
  try {
    const session = await stripe.billingPortal.sessions.create({ customer: customerId, return_url: returnUrl });
    return { url: session.url, message: "" };
  } catch (error) {
    console.error("Billing portal failed", error instanceof Error ? error.message : error);
    return { url: null, message: "The billing page is not available yet. Turn on the Stripe customer portal, then try again." };
  }
}

export async function portalForContact(email: string, phone: string) {
  const supabase = getSupabaseAdmin();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = digits(phone);
  if (!normalizedEmail || normalizedPhone.length < 10) {
    return { url: null, message: "Enter the email and phone on the membership." };
  }
  if (!supabase) return { url: null, message: "Card billing is not connected, so there is no paid membership to open." };
  const { data } = await supabase.from("membership_signups").select("phone, stripe_customer_id, status").ilike("email", normalizedEmail).limit(10);
  const match = (data ?? []).find((row) => row.stripe_customer_id && digits(String(row.phone ?? "")) === normalizedPhone);
  if (!match?.stripe_customer_id) return { url: null, message: "No paid membership matches that email and phone." };
  return portalForCustomer(String(match.stripe_customer_id), `${siteUrl()}/memberships/billing`);
}

export function planTerms() {
  return memberships.map((plan) => ({ name: plan.name, price: formatDollars(plan.priceMonthlyCents), cuts: plan.cuts, terms: renewalTerms(plan) }));
}
