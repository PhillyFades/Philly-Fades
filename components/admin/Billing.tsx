import Link from "next/link";
import type Stripe from "stripe";
import { AdminForm } from "@/components/admin/Form";
import { StatusBadge } from "@/components/admin/ui";
import { formatDollars } from "@/content/pricing";
import { chargeVisit } from "@/lib/admin/actions";
import { formatStamp } from "@/lib/admin/dates";
import type { BookingRow, MembershipRow } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { stripeClient } from "@/lib/billing";
import { cardLinkUrl, cardText, paymentStatusLabel } from "@/lib/visit-billing";

const stripeUrl = (kind: string, id: string) => `https://dashboard.stripe.com/${kind}/${id}`;
const linkClass = "text-sm text-[#6b3f05] underline underline-offset-4";

/** Payment panel body on the visit page: card on file, charge, or the link to add a card. */
export function VisitPayment({ row, plan }: { row: BookingRow; plan: MembershipRow | null }) {
  const status = row.payment_status || "none";
  const card = cardText(row.card_brand, row.card_last4);
  const open = row.status !== "cancelled";
  // Cancelled visits stay chargeable for the late-cancellation fee.
  const canCharge = status !== "paid" && Boolean(row.stripe_payment_method_id);
  const needsCard = open && !row.membership_id && status !== "paid" && !row.stripe_payment_method_id;
  const link = needsCard ? cardLinkUrl(row.id) : "";
  return (
    <div className="space-y-2 text-sm text-[#4a443d]">
      <p className={status === "failed" || (needsCard && row.payment_method === "pending_card") ? "font-semibold text-[#8a4b0a]" : "font-semibold text-[#1c1915]"}>
        {paymentStatusLabel(status, row.payment_method)}
      </p>
      {card ? <p>{card}{row.card_exp ? ` · expires ${row.card_exp}` : ""}</p> : null}
      {status === "paid" && row.amount_paid_cents ? (
        <p>{formatDollars(row.amount_paid_cents)} charged{row.paid_at ? ` ${formatStamp(row.paid_at)}` : ""}</p>
      ) : null}
      {status === "failed" && row.payment_error ? <p className="text-[#b42318]">{row.payment_error}</p> : null}
      {plan ? (
        <p className="flex items-center gap-2">
          <Link href={adminPath(`/memberships/${plan.id}`)} className={linkClass}>{plan.tier_name}</Link>
          <StatusBadge status={plan.status} />
        </p>
      ) : null}
      {canCharge ? (
        <AdminForm action={chargeVisit} compact submitLabel="Charge card" confirmText="Charge the card on file now? The client is charged right away.">
          <input type="hidden" name="id" value={row.id} />
          <label className="mr-2 inline-flex items-center gap-1">
            <span className="sr-only">Visit total in dollars</span>$
            <input
              name="amount"
              inputMode="decimal"
              required
              defaultValue={row.fee_cents && open ? (row.fee_cents / 100).toFixed(2) : ""}
              placeholder="100.00"
              className="h-10 w-24 rounded-full border border-[#d9d1c3] bg-white px-3 text-[#1c1915]"
            />
          </label>
        </AdminForm>
      ) : null}
      {link ? (
        <div>
          <p className="text-xs">Send this link so the client can save a card. Nothing is charged until you charge it here.</p>
          <input readOnly value={link} aria-label="Card link" className="mt-1 h-9 w-full rounded-lg border border-[#d9d1c3] bg-[#faf8f4] px-2 font-mono text-xs text-[#1c1915]" />
          {row.client_phone ? (
            <a href={`sms:${row.client_phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(`Philly Fades: save a card for your home visit here. It is not charged until after the visit. ${link}`)}`} className={`mt-1 inline-block ${linkClass}`}>
              Text the link
            </a>
          ) : null}
        </div>
      ) : null}
      {row.stripe_payment_intent_id ? (
        <a href={stripeUrl("payments", row.stripe_payment_intent_id)} target="_blank" rel="noreferrer" className={`block ${linkClass}`}>Open the payment in Stripe</a>
      ) : row.stripe_customer_id ? (
        <a href={stripeUrl("customers", row.stripe_customer_id)} target="_blank" rel="noreferrer" className={`block ${linkClass}`}>Open the customer in Stripe</a>
      ) : null}
    </div>
  );
}

async function subscriptionFor(id: string) {
  const stripe = stripeClient();
  if (!stripe) return null;
  try {
    return await stripe.subscriptions.retrieve(id, { expand: ["default_payment_method"] });
  } catch (error) {
    console.error("Subscription lookup failed", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Billing panel on the client profile: care plan subscriptions from Stripe and home-visit payments. */
export async function ClientBilling({ visits, plans }: { visits: BookingRow[]; plans: MembershipRow[] }) {
  const subs = await Promise.all(plans.map((plan) => (plan.stripe_subscription_id ? subscriptionFor(plan.stripe_subscription_id) : null)));
  const withCard = [...visits].filter((row) => row.card_last4).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))[0];
  const paid = visits.filter((row) => row.payment_status === "paid");
  const paidTotal = paid.reduce((sum, row) => sum + (row.amount_paid_cents || 0), 0);
  const toCharge = visits.filter((row) => row.status === "completed" && !row.membership_id && row.payment_status !== "paid" && row.payment_method === "pending_card");
  const noCard = visits.filter((row) => row.status !== "cancelled" && row.payment_method === "pending_card" && !row.stripe_payment_method_id && row.payment_status !== "paid");
  const customer = plans.find((plan) => plan.stripe_customer_id)?.stripe_customer_id || withCard?.stripe_customer_id;

  return (
    <section className="mt-3 rounded-2xl border border-white/70 bg-white p-4">
      <h2 className="text-sm font-medium text-[#6b645c]">Billing</h2>
      <div className="mt-3 grid gap-4 text-sm md:grid-cols-2">
        <div>
          <h3 className="text-xs text-[#6b645c]">Care plan</h3>
          {plans.length ? (
            <ul className="mt-1 space-y-2">
              {plans.map((plan, index) => (
                <li key={plan.id} className="leading-5 text-[#1c1915]">
                  <span className="font-semibold">{plan.tier_name}</span> · {planBilling(plan, subs[index])}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-[#1c1915]">No care plan.</p>
          )}
        </div>
        <div>
          <h3 className="text-xs text-[#6b645c]">Home visits</h3>
          <ul className="mt-1 space-y-1 leading-5 text-[#1c1915]">
            <li>{withCard ? `Card on file: ${cardText(withCard.card_brand, withCard.card_last4)}` : "No card on file"}</li>
            <li>{paid.length ? `${formatDollars(paidTotal)} charged through Stripe for ${paid.length} ${paid.length === 1 ? "visit" : "visits"}` : "Nothing charged through Stripe yet"}</li>
            {toCharge.length ? <li className="font-semibold text-[#8a4b0a]">{toCharge.length} completed {toCharge.length === 1 ? "visit" : "visits"} not charged yet</li> : null}
            {noCard.length ? <li className="font-semibold text-[#8a4b0a]">{noCard.length} open {noCard.length === 1 ? "visit has" : "visits have"} no card yet</li> : null}
          </ul>
        </div>
      </div>
      {customer ? (
        <a href={stripeUrl("customers", customer)} target="_blank" rel="noreferrer" className={`mt-3 inline-block ${linkClass}`}>Open in Stripe</a>
      ) : null}
    </section>
  );
}

function planBilling(plan: MembershipRow, sub: Stripe.Subscription | null) {
  if (!plan.stripe_subscription_id) return plan.status === "pending_payment" ? "card not collected, never paid" : "no Stripe subscription";
  if (!sub) return `Stripe subscription ${plan.status}, details unavailable`;
  const method = typeof sub.default_payment_method === "object" ? sub.default_payment_method : null;
  const card = method?.card ? cardText(method.card.brand, method.card.last4) : "";
  const renews = sub.items.data[0]?.current_period_end;
  const state = sub.status === "active" ? "paid and active" : sub.status.replaceAll("_", " ");
  return [
    state,
    card,
    sub.cancel_at_period_end ? "cancels at period end" : renews && sub.status === "active" ? `renews ${new Date(renews * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" })}` : "",
  ].filter(Boolean).join(" · ");
}
