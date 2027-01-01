import Link from "next/link";
import { EditClientDrawer } from "@/components/admin/EditClient";
import { StatusBadge } from "@/components/admin/ui";
import { addressTypeLabel, reasonLabel } from "@/content/compliance";
import { formatDollars } from "@/content/pricing";
import { bookingKey, mapsUrl, planText, serviceStyle, serviceType, telHref } from "@/lib/admin/clients";
import type { BookingRow } from "@/lib/admin/data";
import { formatWhen, newYorkToday } from "@/lib/admin/dates";
import { adminPath } from "@/lib/admin/path";
import { smsHref, visitReminder } from "@/lib/admin/reminder";
import { toConfirm } from "@/lib/admin/todo";
import { NewTabNote } from "@/components/ui";
import { visitPlace, visitWhen } from "@/lib/admin/visit";

// hideClient: on the client's own page the name and contacts are already in the header.
export function VisitCard({ row, hideClient = false }: { row: BookingRow; hideClient?: boolean }) {
  const when = visitWhen(row);
  const place = visitPlace(row);
  const type = serviceType(row);
  const style = serviceStyle[type];
  const tel = telHref(row.client_phone);
  const reason = reasonLabel(row.qualifying_reason);
  const addressType = addressTypeLabel(row.service_address_type);
  const muted = row.status === "cancelled" || row.status === "completed";
  const day = row.scheduled_date || row.requested_date;
  // Same confirmation text as This week and the visit page, only while the visit is still ahead.
  const reminder = tel && !muted && day >= newYorkToday() ? visitReminder(row.client_name, formatWhen(day, row.scheduled_time || row.requested_time), place.line) : null;
  return (
    <article className={`frost-tint tint-${type} relative flex flex-col overflow-hidden ${muted ? "opacity-75" : ""}`}>
      <span aria-hidden className={`absolute inset-y-3 left-0 w-1.5 rounded-r-full ${style.bar}`} />
      <div className="flex flex-1 flex-col p-4 pl-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.chip} ring-1 ring-white/70`}>{style.label}</span>
          <StatusBadge status={row.status} />
        </div>

        <Link href={adminPath(`/bookings/${row.id}`)} className="mt-3 block hover:text-white">
          <span className="block font-display text-xl leading-tight tracking-tight text-white">{when.primary}</span>
          <span className="text-xs text-soft">{when.note}</span>
        </Link>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold text-white">{planText(row.fee_plan)}</span>
          {/* Care plan rows already say "$275/mo" in the plan text, so the same amount is not repeated. */}
          {row.fee_cents != null && !planText(row.fee_plan).includes(formatDollars(row.fee_cents)) ? <span className="text-soft">{formatDollars(row.fee_cents)}</span> : null}
        </p>

        {hideClient ? null : <div className="mt-3 border-t border-line pt-3">
          <div className="-my-1.5 flex items-center justify-between gap-2">
          <Link
            href={adminPath(`/clients/${bookingKey(row)}`)}
            className="inline-flex min-h-9 items-center text-base font-semibold text-white underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]"
          >
            {row.client_name}
          </Link>
          <EditClientDrawer client={{ name: row.client_name, phone: row.client_phone, email: row.client_email }} />
          </div>
          <div className="flex flex-wrap gap-x-3 text-sm">
            {tel ? (
              <a href={tel} className="inline-flex min-h-9 items-center text-gold hover:underline">
                {row.client_phone}
              </a>
            ) : null}
            {reminder ? (
              <a href={smsHref(tel!, reminder)} className="inline-flex min-h-9 items-center text-gold hover:underline">
                {toConfirm.includes(row.status) ? "Text to confirm" : "Text a reminder"}
              </a>
            ) : null}
            {row.client_email ? (
              <a href={`mailto:${row.client_email}`} className="inline-flex min-h-9 min-w-0 items-center truncate text-gold hover:underline">
                {row.client_email}
              </a>
            ) : null}
          </div>
        </div>}

        <a
          href={mapsUrl(place.line)}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-start gap-2 rounded-2xl bg-white/5 px-3 py-2 text-sm leading-5 text-white hover:bg-white/10"
        >
          <span aria-hidden className="mt-0.5 text-gold">⌖</span>
          <span>
            {place.line}
            <span className="block text-xs text-soft">
              {[addressType, place.county ? `${place.county} County` : ""].filter(Boolean).join(" · ")} · Open in Google Maps
              <NewTabNote />
            </span>
          </span>
        </a>

        <p className="mt-3 text-xs text-soft">
          {/* The missing-reason warning is for visits still to happen; a cancelled or completed one has nothing left to fix. */}
          {reason ? reason : muted ? "No qualifying reason on file" : <span className="font-medium text-[#ffb547]">No qualifying reason on file</span>}
        </p>
      </div>
    </article>
  );
}

export function ServiceLegend() {
  return (
    <ul className="flex flex-wrap gap-2 text-xs" aria-label="Card colors">
      {Object.values(serviceStyle).map((style) => (
        <li key={style.label} className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium ${style.chip}`}>
          <span aria-hidden className={`h-2 w-2 rounded-full ${style.bar}`} />
          {style.label}
        </li>
      ))}
    </ul>
  );
}
