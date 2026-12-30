"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useDrawerClose } from "@/components/admin/drawer";
import type { AdminResult } from "@/lib/admin/actions";
import { pendingLabel } from "@/lib/admin/pending-label";

export function AdminForm({
  action,
  children,
  confirmText,
  submitLabel = "Save",
  tone = "primary",
  compact = false,
  cancelHref,
}: {
  action: (formData: FormData) => Promise<AdminResult>;
  children: ReactNode;
  confirmText?: string;
  submitLabel?: string;
  tone?: "primary" | "danger";
  compact?: boolean;
  cancelHref?: string;
}) {
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);
  const [link, setLink] = useState("");
  const [pending, setPending] = useState(false);
  const closeDrawer = useDrawerClose();
  const router = useRouter();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A field named confirm_text overrides the prop, so the fields can word the question for what was filled in ("" skips it).
    const field = event.currentTarget.elements.namedItem("confirm_text");
    const question = field instanceof HTMLInputElement ? field.value : confirmText;
    if (question && !window.confirm(question)) return;
    setPending(true);
    // A dropped connection or server crash rejects instead of returning a result; say so and free the button.
    const result = await action(new FormData(event.currentTarget)).catch(
      (): AdminResult => ({ ok: false, message: "That did not go through. Check the connection and try again." }),
    );
    setPending(false);
    setToast(result);
    setLink(result.link || "");
    if (result.href) {
      window.location.assign(result.href);
      return;
    }
    if (result.ok) router.refresh();
    if (result.ok && closeDrawer && !result.link) window.setTimeout(closeDrawer, 600);
  }

  const buttonClass =
    tone === "danger"
      ? "inline-flex h-10 items-center rounded-full border border-[#ff8a80] bg-white/5 px-4 text-sm font-semibold text-[#ff8a80] hover:bg-[#ff8a80]/10 disabled:opacity-60"
      : compact ? "inline-flex h-10 items-center rounded-full bg-sun hover:bg-[#ffd633] px-4 text-sm font-semibold text-ink disabled:opacity-60" : "inline-flex h-9 items-center rounded-full bg-sun hover:bg-[#ffd633] px-4 text-sm font-semibold text-ink disabled:opacity-60";

  return (
    <form onSubmit={onSubmit} className={compact ? "inline-flex" : "space-y-4"}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? pendingLabel(submitLabel) : submitLabel}
        </button>
        {cancelHref ? (
          <Link href={cancelHref} className="inline-flex h-9 items-center text-sm text-muted hover:text-white">
            Cancel
          </Link>
        ) : closeDrawer && tone !== "danger" ? (
          <button type="button" onClick={closeDrawer} className="inline-flex h-9 items-center text-sm text-muted hover:text-white">
            Cancel
          </button>
        ) : null}
      </div>
      {link ? (
        <label className="block text-xs text-muted">
          Payment link
          <input readOnly value={link} onFocus={(event) => event.currentTarget.select()} className="mt-1" />
        </label>
      ) : null}
      {toast ? (
        <p
          role="status"
          className={`fixed bottom-4 right-4 z-50 max-w-xs rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg ${toast.ok ? "bg-sun text-ink" : "bg-[#3a1414] text-[#ffb4b4]"}`}
        >
          {toast.message}
        </p>
      ) : null}
    </form>
  );
}

export function QuietLabel({ children }: { children: ReactNode }) {
  return <span className="mb-2 block text-sm text-white">{children}</span>;
}

