import { Suspense } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminField, AdminFields, PageHeading, RecordCard } from "@/components/admin/fields";
import { DataTable, EmptyState, Td, Th, Warning } from "@/components/admin/ui";
import { importContacts, optOutContact, sendCampaign } from "@/lib/admin/actions";
import { loadEngage } from "@/lib/admin/data";

// A promo to every client can take a few minutes of texts and emails.
export const maxDuration = 300;

export default function EngagePage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Engage />
    </Suspense>
  );
}

const channels = [
  { value: "sms", label: "Text" },
  { value: "email", label: "Email" },
  { value: "both", label: "Text and email" },
];

async function Engage() {
  const data = await loadEngage();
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
      <section className="mb-8 max-w-2xl rounded-[24px] border border-line bg-card p-4">
        <h2 className="mb-3 font-display text-xl leading-none">New promo</h2>
        <AdminForm action={sendCampaign} submitLabel="Send" confirmText={`Send this to everyone on the list? Texts go to ${data.texts.length} and emails to ${data.emails.length}, depending on what you chose.`}>
          <AdminFields>
            <AdminField label="Send by" name="channel" options={channels} defaultValue="sms" />
            <AdminField label="Email subject" name="subject" span={2} placeholder="Holiday cuts: 20% off this week" />
            <AdminField label="Message" name="message" rows={5} span={3} required placeholder="Book a holiday cut this week and get 20% off. Book at phillyfadesbuzzboxx.com" />
            <AdminField label="Send a test only to (your cell or email)" name="test_to" span={3} />
          </AdminFields>
          <p className="text-xs leading-5 text-muted">
            Texts end with &ldquo;Reply STOP to opt out&rdquo; and stay under 300 characters. Emails go from the Google account connected on Account and end with an unsubscribe line. Fill in the test box to see it on your own phone first; leave it empty to send to everyone.
          </p>
        </AdminForm>
      </section>
      <h2 className="mb-2 font-display text-xl leading-none">Sent</h2>
      {data.campaigns.length ? (
        <DataTable>
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>By</Th>
              <Th>Message</Th>
              <Th>Sent</Th>
            </tr>
          </thead>
          <tbody>
            {data.campaigns.map((row) => (
              <tr key={row.id}>
                <Td>{row.created_at.slice(0, 10)}</Td>
                <Td>{channels.find((item) => item.value === row.channel)?.label}</Td>
                <Td>
                  {row.subject ? <span className="block font-medium">{row.subject}</span> : null}
                  <span className="line-clamp-2 text-soft">{row.body}</span>
                </Td>
                <Td>{row.sent_count}{row.failed_count ? `, ${row.failed_count} failed` : ""}</Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      ) : (
        <EmptyState>Nothing sent yet.</EmptyState>
      )}
      <p className="mt-4 text-xs text-muted">{data.contacts} uploaded contacts on file.</p>
    </>
  );
}
