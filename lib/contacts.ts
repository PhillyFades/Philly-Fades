import { site } from "../content/site";
import { toE164 } from "./sms";

export type Contact = { name: string; phone: string; email: string };
export type ContactRow = Contact & { id: string; opted_out: boolean };

function cleanEmail(value: string) {
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

function contact(name: string, phone: string, email: string): Contact | null {
  const row = { name: name.trim().slice(0, 120), phone: toE164(phone) ?? "", email: cleanEmail(email) };
  return row.phone || row.email ? row : null;
}

// One CSV line into cells. Handles quoted cells with commas and doubled quotes.
function csvCells(line: string) {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted && char === '"' && line[i + 1] === '"') {
      cell += '"';
      i += 1;
    } else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      cells.push(cell);
      cell = "";
    } else cell += char;
  }
  return [...cells, cell].map((value) => value.trim());
}

function parseVcards(text: string) {
  return text.split(/BEGIN:VCARD/i).slice(1).map((card) => {
    // Folded vCard lines continue with a leading space.
    const lines = card.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
    const value = (key: string) => lines.find((line) => new RegExp(`^(item\\d+\\.)?${key}[;:]`, "i").test(line))?.split(":").slice(1).join(":") ?? "";
    const structured = value("N").split(";");
    const name = value("FN") || [structured[1], structured[0]].filter(Boolean).join(" ");
    return contact(name, value("TEL"), value("EMAIL"));
  });
}

function parseCsv(text: string) {
  const [head = "", ...rows] = text.split(/\r?\n/).filter((line) => line.trim());
  const headers = csvCells(head).map((cell) => cell.toLowerCase());
  const find = (...words: string[]) => headers.findIndex((cell) => words.some((word) => cell.includes(word)));
  const first = find("first name", "given name");
  const last = find("last name", "family name");
  const full = headers.findIndex((cell) => cell === "name" || cell === "full name" || cell === "display name");
  const phone = find("phone", "mobile", "cell");
  const email = find("e-mail", "email");
  if (phone < 0 && email < 0) return [];
  return rows.map((line) => {
    const cells = csvCells(line);
    const name = full >= 0 ? cells[full] : [cells[first] ?? "", cells[last] ?? ""].join(" ");
    return contact(name || "", cells[phone] ?? "", cells[email] ?? "");
  });
}

/** Contacts from a vCard export (iPhone, Android) or a CSV with a header row (Google, Outlook, a spreadsheet). */
export function parseContacts(text: string) {
  const parsed = /BEGIN:VCARD/i.test(text) ? parseVcards(text) : parseCsv(text);
  return dedupe(parsed.filter((row): row is Contact => row !== null));
}

export function contactKeys(row: { phone: string; email: string }) {
  return [toE164(row.phone || ""), row.email?.trim().toLowerCase()].filter((key): key is string => Boolean(key));
}

/** Drops later rows that share a phone or email with an earlier one. */
export function dedupe<T extends { phone: string; email: string }>(rows: T[]) {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const rowKeys = contactKeys(row);
    if (rowKeys.some((key) => seen.has(key))) return false;
    rowKeys.forEach((key) => seen.add(key));
    return true;
  });
}

/** Everyone who can get a promo: clients and uploaded contacts, once each, minus anyone who opted out. */
export function audience(clients: Contact[], contacts: ContactRow[]) {
  const out = new Set(contacts.filter((row) => row.opted_out).flatMap(contactKeys));
  const byKey = new Map<string, Contact>();
  const everyone: Contact[] = [];
  for (const row of [...contacts.filter((item) => !item.opted_out), ...clients]) {
    const rowKeys = contactKeys(row);
    if (rowKeys.some((key) => out.has(key))) continue;
    const known = rowKeys.map((key) => byKey.get(key)).find(Boolean);
    // Same person twice: fill in the phone or email the first record lacked.
    const merged = known ?? { name: row.name, phone: "", email: "" };
    merged.phone ||= toE164(row.phone || "") ?? "";
    merged.email ||= cleanEmail(row.email || "");
    if (!known) everyone.push(merged);
    contactKeys(merged).forEach((key) => byKey.set(key, merged));
  }
  return {
    everyone,
    texts: everyone.filter((row) => row.phone),
    emails: everyone.filter((row) => row.email),
    optedOut: contacts.filter((row) => row.opted_out).length,
  };
}

export function promoSms(message: string) {
  return `${site.name}: ${message.trim()} Reply STOP to opt out.`;
}

export function promoEmail(message: string) {
  return `${message.trim()}\n\n${site.name} · ${site.phone}\nReply "unsubscribe" to stop these emails.`;
}

// How many SMS segments a text is billed as: 160/153 characters plain, 70/67 once it has an emoji or curly quote.
// shortcut: anything outside printable ASCII counts as Unicode (GSM-7 also has £, é, etc.); fine for a cost hint, not billing.
export function smsSegments(text: string) {
  const unicode = /[^\x20-\x7e\n]/.test(text);
  const [single, multi] = unicode ? [70, 67] : [160, 153];
  const length = [...text].length;
  return length <= single ? 1 : Math.ceil(length / multi);
}
