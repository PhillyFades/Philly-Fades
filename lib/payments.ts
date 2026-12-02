import { startMembershipCheckout } from "./billing";

export type CheckoutRequest = {
  kind: "booking" | "membership";
  referenceId: string;
  amountCents: number | null;
  description: string;
  customerEmail: string;
  customerName?: string;
  planId?: string;
  consent?: boolean;
};

export type CheckoutResult = { mode: "request"; url: null } | { mode: "stripe"; url: string };

/**
 * Opens Stripe Checkout for a membership the person already accepted.
 * Invoice, voucher, and unpriced house calls stay on the request path.
 * A missing Stripe key or a missing consent check does not charge anyone.
 */
export async function startCheckout(request: CheckoutRequest): Promise<CheckoutResult> {
  if (request.kind !== "membership" || !request.planId || !request.consent || !request.amountCents) {
    return { mode: "request", url: null };
  }
  try {
    const url = await startMembershipCheckout({
      membershipId: request.referenceId,
      planId: request.planId,
      email: request.customerEmail,
      name: request.customerName || request.customerEmail,
      amountCents: request.amountCents,
      consent: true,
    });
    if (!url) return { mode: "request", url: null };
    return { mode: "stripe", url };
  } catch (error) {
    console.error("Stripe checkout failed", error instanceof Error ? error.message : error);
    return { mode: "request", url: null };
  }
}
