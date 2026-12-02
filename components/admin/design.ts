// Desk rules. Admin screens use these and the components in ui.tsx and fields.tsx.
// The public site stays black and gold. The desk is a light work surface.

export const desk = {
  canvas: "#f4f1ea",
  surface: "#ffffff",
  ink: "#1c1915",
  muted: "#6b645c",
  line: "#e4dfd6",
  accent: "#8a5a12",
  attention: { bg: "#fff6e0", fg: "#6b4e10" },
  good: { bg: "#e5f4e8", fg: "#1d6b3a" },
  quiet: { bg: "#f1efe9", fg: "#3d3a34" },
} as const;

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
