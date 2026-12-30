// The busy label follows the button's verb, so "Send" reads "Sending…" and "Delete" reads "Deleting…".
export function pendingLabel(submitLabel: string) {
  const verb = submitLabel.split(" ")[0];
  if (["Send", "Text", "Email"].includes(verb)) return "Sending…";
  if (verb === "Delete" || verb === "Remove") return `${verb.slice(0, -1)}ing…`;
  return "Saving…";
}
