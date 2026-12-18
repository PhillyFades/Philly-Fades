// Admin uses the public tokens in app/globals.css. Status chip colors are in ui.tsx.

// One job per status color. Do not invent a new color for a single page.
export type DeskTone = "attention" | "good" | "quiet" | "muted";

const attention = new Set(["new", "requested", "pending_payment"]);
const good = new Set(["confirmed", "scheduled", "active", "published"]);
const quiet = new Set(["completed", "paid"]);

export function statusTone(status: string): DeskTone {
  if (attention.has(status)) return "attention";
  if (good.has(status)) return "good";
  if (quiet.has(status)) return "quiet";
  return "muted";
}

export function statusLabel(status: string) {
  if (status === "pending_payment") return "Pending payment";
  if (status === "requested") return "Requested";
  if (status === "new") return "New";
  return status.replaceAll("_", " ").replace(/^\w/, (letter) => letter.toUpperCase());
}
