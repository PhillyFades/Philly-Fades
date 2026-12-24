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

// A friendly nudge for a client who is due for their next cut.
export function checkInText(name: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return `Hi ${first}, it's Mike from Philly Fades. It's been a few weeks since your last cut. Want me to set up your next home visit?`;
}

// Prefilled reply to an event or partnership request: open ones ask for a call, booked ones confirm the day.
export function requestText(name: string, when: string, booked: boolean) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return booked
    ? `Hi ${first}, it's Mike from Philly Fades. Confirming we're set for ${when}. Reply here if anything changes.`
    : `Hi ${first}, it's Mike from Philly Fades. I got your request for ${when}. When's a good time to talk it through?`;
}
