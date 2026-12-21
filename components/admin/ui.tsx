import type { ReactNode } from "react";
import { statusLabel, statusTone, type DeskTone } from "@/components/admin/design";

const toneClass: Record<DeskTone, string> = {
  attention: "bg-sun/15 text-sun",
  good: "bg-[#7ee2a8]/15 text-[#9ff0c1]",
  quiet: "bg-white/10 text-soft",
  muted: "border border-line text-muted",
};

export function PageHeading({ title, lede, action }: { title: ReactNode; lede?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-[2rem] leading-none tracking-tight">{title}</h1>
        {lede ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{lede}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function AdminTitle({ title, lede }: { title: string; lede?: string }) {
  return <PageHeading title={title} lede={lede} />;
}

export function Notice({ children, tone = "attention" }: { children: ReactNode; tone?: "attention" | "plain" }) {
  const className =
    tone === "plain"
      ? "mb-4 rounded-xl border border-line bg-card px-3 py-3 text-sm leading-6 text-white"
      : "mb-4 rounded-xl border border-sun/30 bg-sun/10 px-3 py-3 text-sm leading-6 text-white";
  return <div className={className}>{children}</div>;
}

export function Warning({ message }: { message: string | null }) {
  if (!message) return null;
  return <Notice>{message}</Notice>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line bg-card px-4 py-8 text-sm leading-6 text-muted">{children}</p>;
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${toneClass[statusTone(status)]}`}>{statusLabel(status)}</span>;
}

export function DataTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card">
      <table className="w-full min-w-[720px] text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children }: { children: ReactNode }) {
  return <th className="px-4 py-3 text-xs font-medium text-muted">{children}</th>;
}

export function Td({ children }: { children: ReactNode }) {
  return <td className="border-t border-line px-4 py-3 align-top text-white">{children}</td>;
}
