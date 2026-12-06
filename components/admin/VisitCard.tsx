import Link from "next/link";
import { StatusBadge } from "@/components/admin/ui";
import { addressTypeLabel, reasonLabel } from "@/content/compliance";
import { formatDollars } from "@/content/pricing";
import { bookingKey, mapsUrl, planText, serviceStyle, serviceType, telHref } from "@/lib/admin/clients";
import type { BookingRow } from "@/lib/admin/data";
import { adminPath } from "@/lib/admin/path";
import { visitPlace, visitWhen } from "@/lib/admin/visit";

export function VisitCard({ row }: { row: BookingRow }) {
  const when = visitWhen(row);
  const place = visitPlace(row);
  const type = serviceType(row);
  const style = serviceStyle[type];
  const tel = telHref(row.client_phone);
  const reason = reasonLabel(row.qualifying_reason);
  const addressType = addressTypeLabel(row.service_address_type);
  const muted = row.status === "cancelled" || row.status === "completed";
  return (
    <article className={`frost-tint tint-${type} relative flex flex-col overflow-hidden ${muted ? "opacity-75" : ""}`}>
      <span aria-hidden className={`absolute inset-y-3 left-0 w-1.5 rounded-r-full ${style.bar}`} />
      <div className="flex flex-1 flex-col p-4 pl-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.chip} ring-1 ring-white/70`}>{style.label}</span>
          <StatusBadge status={row.status} />
        </div>

        <Link href={adminPath(`/bookings/${row.id}`)} className="mt-3 block hover:text-[#8a5a12]">
          <span className="block font-display text-xl leading-tight tracking-tight text-[#1c1915]">{when.primary}</span>
          <span className="text-xs text-[#6b645c]">{when.note}</span>
        </Link>

        <div className="mt-3 border-t border-[#1c1915]/10 pt-3">
          <Link
            href={adminPath(`/clients/${bookingKey(row)}`)}
            className="text-base font-semibold text-[#1c1915] underline decoration-[#d9d1c3] underline-offset-4 hover:decoration-[#1c1915]"
          >
            {row.client_name}
          </Link>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {tel ? (
              <a href={tel} className="text-[#8a5a12] hover:underline">
                {row.client_phone}
              </a>
            ) : null}
            {row.client_email ? (
              <a href={`mailto:${row.client_email}`} className="truncate text-[#8a5a12] hover:underline">
                {row.client_email}
              </a>
            ) : null}
          </div>
        </div>

        <a
          href={mapsUrl(place.line)}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-start gap-2 rounded-2xl bg-white/65 px-3 py-2 text-sm leading-5 text-[#1c1915] hover:bg-white/90"
        >
          <span aria-hidden className="mt-0.5 text-[#8a5a12]">⌖</span>
          <span>
            {place.line}
            <span className="block text-xs text-[#6b645c]">
              {[addressType, place.county ? `${place.county} County` : ""].filter(Boolean).join(" · ")} · Open in Google Maps
            </span>
          </span>
        </a>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6b645c]">
          <span className="font-medium text-[#1c1915]">{planText(row.fee_plan)}</span>
          {row.fee_cents != null ? <span>{formatDollars(row.fee_cents)}</span> : null}
          {reason ? <span>{reason}</span> : <span className="text-[#9a5b12]">No qualifying reason on file</span>}
        </div>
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
