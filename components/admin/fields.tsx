import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeading } from "@/components/admin/ui";

export { PageHeading };

export function RecordName({ href, children }: { href: string; children: ReactNode }) {
  return (
    // The ::after covers the whole RecordCard, so the card is one tap target; other links in the card sit above it with relative z-10.
    <Link href={href} className="font-display text-2xl leading-none tracking-tight text-white after:absolute after:inset-0 after:rounded-xl hover:text-sun">
      {children}
    </Link>
  );
}

export function RecordCard({ children }: { children: ReactNode }) {
  return <article className="relative flex flex-col rounded-xl border border-line bg-card p-4">{children}</article>;
}

export function RecordGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

export function ReadOnlyGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 lg:grid-cols-3">{children}</dl>;
}

export function ReadOnlyField({ label, value, wide }: { label: string; value?: ReactNode; wide?: boolean }) {
  const empty = value == null || value === "";
  return (
    <div className={wide ? "col-span-2 lg:col-span-3" : "min-w-0"}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm leading-5 text-white">{empty ? "—" : value}</dd>
    </div>
  );
}

export function Badge({ children, tone = "gold" }: { children: ReactNode; tone?: "gold" | "sun" | "muted" }) {
  const tones = {
    gold: "bg-sun/15 text-sun",
    sun: "bg-sun/15 text-sun",
    muted: "bg-white/10 text-muted",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function AdminFields({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 items-end gap-2.5 sm:grid-cols-3">{children}</div>;
}

export function AdminCheckRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{children}</div>;
}

export function AdminCheck({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-white">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} />
      {label}
    </label>
  );
}

type FieldWidth = "narrow" | "full";

export function AdminField({
  label,
  name,
  defaultValue,
  value,
  onValue,
  type = "text",
  options,
  rows,
  width = "full",
  span,
  required,
  placeholder,
  inputMode,
  autoComplete,
  minLength,
}: {
  label: string;
  name: string;
  defaultValue?: string | number | null;
  value?: string;
  onValue?: (value: string) => void;
  type?: string;
  options?: { value: string; label: string }[];
  rows?: number;
  width?: FieldWidth;
  span?: 1 | 2 | 3;
  required?: boolean;
  placeholder?: string;
  inputMode?: "decimal" | "numeric" | "text" | "email" | "tel" | "url";
  autoComplete?: string;
  minLength?: number;
}) {
  const spanClass = span === 3 ? "col-span-2 sm:col-span-3" : span === 2 ? "col-span-2" : "";
  const widthClass = width === "narrow" ? "max-w-[9.5rem]" : "";
  const controlled = value !== undefined;
  return (
    <label className={`block text-xs text-muted ${spanClass} ${widthClass}`}>
      {label}
      {options ? (
        <select name={name} defaultValue={defaultValue == null ? "" : String(defaultValue)} required={required} className="mt-1">
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : rows ? (
        <textarea
          name={name}
          rows={rows}
          defaultValue={defaultValue == null ? "" : String(defaultValue)}
          required={required}
          placeholder={placeholder}
          className="mt-1"
        />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          minLength={minLength}
          className="mt-1"
          {...(controlled
            ? { value, onChange: (event: { target: { value: string } }) => onValue?.(event.target.value) }
            : { defaultValue: defaultValue == null ? "" : String(defaultValue) })}
        />
      )}
    </label>
  );
}

export function yesNo(value: boolean | null | undefined) {
  if (value == null) return "—";
  return value ? "Yes" : "No";
}
