import { handleStripeWebhook } from "@/lib/billing";

export async function POST(request: Request) {
  const payload = await request.text();
  const result = await handleStripeWebhook(payload, request.headers.get("stripe-signature"));
  return new Response(result.body, { status: result.status });
}
