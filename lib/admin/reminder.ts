// Prefilled text and email for Mike to confirm a visit with the client from his own phone.
// forName: a coordinator who booked for someone else gets "the home visit for <client>".
export function visitReminder(name: string, when: string, place: string, forName = "") {
  const first = name.trim().split(/\s+/)[0] || "there";
  const whose = forName.trim() ? `the home visit for ${forName.trim()}` : "your home visit";
  return `Hi ${first}, it's Mike from Philly Fades. Confirming ${whose} on ${when.replace(" · ", " at ")}${place ? `, at ${place}` : ""}. Reply here if anything changes.`;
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
export function requestText(name: string, whenLabel: string, booked: boolean) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const when = whenLabel.replace(" · ", " at ");
  return booked
    ? `Hi ${first}, it's Mike from Philly Fades. Confirming we're set for ${when}. Reply here if anything changes.`
    : `Hi ${first}, it's Mike from Philly Fades. I got your request for ${when}. When's a good time to talk it through?`;
}

// Prefilled text from a care plan card: a payment nudge while pending, a booking ask when visits are left unbooked.
export function planText(name: string, plan: string, situation: { pending: boolean; left: number; paused?: boolean }) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const hi = `Hi ${first}, it's Mike from Philly Fades.`;
  if (situation.paused) return `${hi} Your care plan, ${plan}, is on pause. Want to start it back up?`;
  if (situation.pending) return `${hi} Your care plan, ${plan}, starts once the first payment goes through. Want me to resend the payment link?`;
  if (situation.left > 0) return `${hi} You have ${situation.left} ${situation.left === 1 ? "visit" : "visits"} left on your care plan this month. What day works for the next one?`;
  return `${hi} `;
}

// A nudge for an event payment link that was sent but not paid yet, with the link itself.
export function paymentLinkText(name: string, when: string, url: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return `Hi ${first}, it's Mike from Philly Fades. Here's the payment link for ${when}: ${url}`;
}

// Mike's own text to a staff member about an event they were offered, left open for him to finish.
export function staffEventText(name: string, packageName: string, when: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return `Hi ${first}, it's Mike from Philly Fades. About the ${packageName.toLowerCase()} on ${when}: `;
}
