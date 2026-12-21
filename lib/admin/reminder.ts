// Prefilled text and email for Mike to confirm a visit with the client from his own phone.
export function visitReminder(name: string, when: string, place: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return `Hi ${first}, it's Mike from Philly Fades. Confirming your home visit on ${when.replace(" · ", " at ")}${place ? `, at ${place}` : ""}. Reply here if anything changes.`;
}

// "?&body=" is read by both iPhone and Android messaging apps.
export function smsHref(tel: string, body: string) {
  return `${tel.replace("tel:", "sms:")}?&body=${encodeURIComponent(body)}`;
}

export function mailHref(email: string, subject: string, body: string) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
