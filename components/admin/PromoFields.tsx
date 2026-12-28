"use client";

import { useState } from "react";
import { AdminField, AdminFields } from "@/components/admin/fields";
import { promoSms, smsSegments } from "@/lib/contacts";

// Texts over this are refused by sendCampaign in lib/admin/actions.ts.
const textLimit = 300;

const sms = (channel: string) => channel !== "email";

// The new-promo fields: the subject only shows when an email goes out, and texts get a live character count.
export function PromoFields({
  channels,
  texts: everyoneTexts,
  emails: everyoneEmails,
  due,
  initial,
}: {
  channels: { value: string; label: string }[];
  texts: number;
  emails: number;
  due: { people: number; texts: number; emails: number };
  initial?: { channel: string; subject: string | null; body: string };
}) {
  const [channel, setChannel] = useState(initial?.channel ?? "sms");
  const [message, setMessage] = useState(initial?.body.trim() ?? "");
  const length = message.length;
  const [testTo, setTestTo] = useState("");
  const [group, setGroup] = useState("everyone");
  const texts = group === "due" ? due.texts : everyoneTexts;
  const emails = group === "due" ? due.emails : everyoneEmails;
  const reach = [sms(channel) ? `${texts} by text` : "", channel !== "sms" ? `${emails} by email` : ""].filter(Boolean).join(" and ");
  const summary = testTo ? `Test only: goes to ${testTo}.` : `Goes to ${reach}.`;
  const over = sms(channel) && length > textLimit;
  return (
    <div
      className="contents"
      onChange={(event) => {
        const target = event.target;
        if (target instanceof HTMLSelectElement && target.name === "channel") setChannel(target.value);
        if (target instanceof HTMLSelectElement && target.name === "audience") setGroup(target.value);
      }}
      onInput={(event) => {
        const target = event.target;
        if (target instanceof HTMLTextAreaElement && target.name === "message") setMessage(target.value.trim());
        if (target instanceof HTMLInputElement && target.name === "test_to") setTestTo(target.value.trim());
      }}
    >
      <AdminFields>
        <AdminField label="Send by" name="channel" options={channels} defaultValue={channel} />
        <AdminField
          label="Send to"
          name="audience"
          span={2}
          options={[
            { value: "everyone", label: "Everyone on the list" },
            { value: "due", label: `Clients due for a cut (${due.people})` },
          ]}
          defaultValue="everyone"
        />
        {channel === "sms" ? null : <AdminField label="Email subject" name="subject" span={2} defaultValue={initial?.subject} placeholder="Holiday cuts: 20% off this week" />}
        <AdminField label="Message" name="message" rows={5} span={3} required defaultValue={initial?.body} placeholder="Book a holiday cut this week and get 20% off. Book at phillyfadesbuzzboxx.com" />
        {sms(channel) ? (
          <p aria-live="polite" className={`col-span-2 -mt-1 text-xs sm:col-span-3 ${over ? "text-[#ffb547]" : "text-muted"}`}>
            {length} / {textLimit} characters for the text{over ? `. Cut ${length - textLimit} to send by text.` : ""}
          </p>
        ) : null}
        {sms(channel) && message ? (
          <div className="col-span-2 rounded-xl border border-line bg-white/5 p-3 text-sm sm:col-span-3">
            <p className="text-xs text-muted">
              Each person gets{smsSegments(promoSms(message)) > 1 ? `, billed as ${smsSegments(promoSms(message))} texts` : ""}:
            </p>
            <p className="mt-1 whitespace-pre-wrap text-white">{promoSms(message)}</p>
          </div>
        ) : null}
        <AdminField label="Send a test only to (your cell or email)" name="test_to" span={3} />
        <p aria-live="polite" className="col-span-2 text-sm font-medium text-white sm:col-span-3">{summary}</p>
      </AdminFields>
      <input type="hidden" name="confirm_text" value={testTo ? "" : `Send this to ${group === "due" ? "every client due for a cut" : "everyone"}? ${reach}.`} />
    </div>
  );
}
