import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminField, PageHeading, RecordCard } from "@/components/admin/fields";
import { PromoFields } from "@/components/admin/PromoFields";
import { EmptyState, Warning } from "@/components/admin/ui";
import { importContacts, optOutContact, sendCampaign } from "@/lib/admin/actions";
import { formatStamp } from "@/lib/admin/dates";
import { loadEngage } from "@/lib/admin/data";

// A promo to every client can take a few minutes of texts and emails.
export const maxDuration = 300;

export default function EngagePage({ searchParams }: { searchParams: Promise<{ reuse?: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Engage searchParams={searchParams} />
    </Suspense>
  );
}

const channels = [
  { value: "sms", label: "Text" },
  { value: "email", label: "Email" },
  { value: "both", label: "Text and email" },
];

async function Engage({ searchParams }: { searchParams: Promise<{ reuse?: string }> }) {
  const [data, { reuse }] = await Promise.all([loadEngage(), searchParams]);
  const again = data.campaigns.find((row) => row.id === reuse);
  return (
    <>
      <PageHeading
        title="Engage"
        lede="Send promotions, deals and newsletters to your clients and uploaded contacts. Each person gets it once, and anyone who opted out is skipped."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <EditDrawer title="Upload contacts" trigger="Upload contacts">
              <AdminForm action={importContacts} submitLabel="Add contacts">
                <p className="text-sm leading-5 text-muted">
                  On iPhone, open Contacts, tap Lists, hold All Contacts, then Export to get a .vcf file. Google Contacts and spreadsheets work as .csv with a header row. Contacts already on file are skipped.
                </p>
                <label className="block text-xs text-muted">
                  Contacts file (.vcf or .csv)
                  <input type="file" name="file" accept=".vcf,.csv,text/vcard,text/csv" className="mt-1" />
                </label>
                <AdminField label="Or paste a CSV" name="pasted" rows={4} placeholder={"Name,Phone,Email\nAna Lee,215-555-0101,ana@example.com"} />
              </AdminForm>
            </EditDrawer>
            <EditDrawer title="Opt someone out" trigger="Opt out">
              <AdminForm action={optOutContact} submitLabel="Opt out">
                <p className="text-sm leading-5 text-muted">
                  For anyone who asks to stop getting promos. People who reply STOP to a text are blocked by Twilio on their own.
                </p>
                <AdminField label="Cell or email" name="contact" required />
              </AdminForm>
            </EditDrawer>
          </div>
        }
      />
      <Warning message={data.warning} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["People", data.everyone.length],
          ["By text", data.texts.length],
          ["By email", data.emails.length],
          ["Opted out", data.optedOut],
        ].map(([label, value]) => (
          <RecordCard key={label}>
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 font-display text-3xl leading-none">{value}</p>
          </RecordCard>
        ))}
      </div>
      <section id="new-promo" className="mb-8 max-w-2xl rounded-[24px] border border-line bg-card p-4">
        <h2 className="mb-3 font-display text-xl leading-none">{again ? "New promo, from a past one" : "New promo"}</h2>
        <AdminForm key={again?.id} action={sendCampaign} submitLabel="Send">
          <PromoFields channels={channels} texts={data.texts.length} emails={data.emails.length} due={{ people: data.due.everyone.length, texts: data.due.texts.length, emails: data.due.emails.length }} initial={again} />
          <p className="text-xs leading-5 text-muted">
            Texts end with &ldquo;Reply STOP to opt out&rdquo;. Emails go from the Google account connected on Account and end with an unsubscribe line. Fill in the test box to see it on your own phone first; leave it empty to send to everyone.
          </p>
        </AdminForm>
      </section>
      <h2 className="mb-2 font-display text-xl leading-none">Sent</h2>
      {data.campaigns.length ? (
        <ul className="divide-y divide-line rounded-xl border border-line bg-card text-sm">
          {data.campaigns.map((row) => (
            <li key={row.id} className="flex gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">
                  {formatStamp(row.created_at)} · {channels.find((item) => item.value === row.channel)?.label}
                </p>
                {row.subject ? <p className="font-medium text-white">{row.subject}</p> : null}
                <p className="line-clamp-2 text-soft">{row.body}</p>
                <a href={`?reuse=${row.id}#new-promo`} className="inline-flex min-h-9 items-center text-gold hover:underline">
                  Use again
                </a>
              </div>
              <p className="shrink-0 text-right text-white">
                {row.sent_count} sent
                {row.failed_count ? <span className="block text-xs text-[#ffb547]">{row.failed_count} failed</span> : null}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>Nothing sent yet.</EmptyState>
      )}
      <p className="mt-4 text-xs text-muted">{data.contacts} uploaded {data.contacts === 1 ? "contact" : "contacts"} on file.</p>
    </>
  );
}
