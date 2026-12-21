"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const DrawerClose = createContext<(() => void) | null>(null);

export function useDrawerClose() {
  return useContext(DrawerClose);
}

export function EditDrawer({
  title,
  trigger = "Edit",
  tone = "quiet",
  triggerClass,
  label,
  children,
}: {
  title: string;
  trigger?: ReactNode;
  tone?: "quiet" | "primary";
  /** Replaces the tone's button look, for a name or icon that opens the drawer. */
  triggerClass?: string;
  /** Accessible name when the trigger is only an icon. */
  label?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const buttonClass =
    triggerClass ??
    (tone === "primary"
      ? "inline-flex h-9 items-center rounded-full bg-sun hover:bg-[#ffd633] px-3 text-sm font-semibold text-ink"
      : "inline-flex h-8 items-center rounded-lg border border-white/20 bg-white/5 px-3 text-xs font-semibold text-white hover:border-gold");

  return (
    <DrawerClose.Provider value={() => setOpen(false)}>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass} aria-label={label} title={label}>
        {trigger}
      </button>
      {/* Portal: a frosted (backdrop-filter) ancestor would otherwise trap the fixed overlay inside its box. */}
      {open ? createPortal(
        <div className="admin-ui fixed inset-0 z-50 flex justify-end bg-black/70" onMouseDown={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="h-full w-full max-w-md overflow-y-auto border-l border-line bg-[#141416] p-4 text-white shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl leading-none">{title}</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted hover:text-white">
                Close
              </button>
            </div>
            {children}
          </div>
        </div>,
        document.body,
      ) : null}
    </DrawerClose.Provider>
  );
}
