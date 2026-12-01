"use server";

import { redirect } from "next/navigation";
import { portalForContact } from "@/lib/billing";

export async function openMembershipBilling(_previous: { message: string } | null, formData: FormData) {
  const result = await portalForContact(String(formData.get("email") ?? ""), String(formData.get("phone") ?? ""));
  if (result.url) redirect(result.url);
  return { message: result.message || "The billing page did not open." };
}
