"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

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
  const dialog = useRef<HTMLDialogElement>(null);
  // A native modal dialog: the top layer escapes frosted (backdrop-filter) ancestors, the page behind is inert,
  // Escape closes it, and focus goes back to the trigger on close.
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  const close = () => dialog.current?.close();

  const buttonClass =
    triggerClass ??
    (tone === "primary"
      ? "inline-flex h-9 items-center rounded-full bg-sun hover:bg-[#ffd633] px-3 text-sm font-semibold text-ink"
      : "inline-flex h-8 items-center rounded-lg border border-white/20 bg-white/5 px-3 text-xs font-semibold text-white hover:border-gold");

  return (
    <DrawerClose.Provider value={close}>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass} aria-label={label} title={label}>
        {trigger}
      </button>
      {open ? (
        <dialog
          ref={dialog}
          aria-label={title}
          onClose={() => setOpen(false)}
          // Only a press on the dimmed backdrop lands on the dialog element itself.
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
          className="admin-ui m-0 ml-auto h-dvh max-h-none w-full max-w-md overflow-y-auto border-0 border-l border-line bg-[#141416] p-0 text-white shadow-2xl backdrop:bg-black/70"
        >
          <div className="p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl leading-none">{title}</h2>
              <button type="button" onClick={close} className="inline-flex min-h-9 items-center rounded-full border border-white/20 px-3 text-sm text-muted hover:border-gold hover:text-white">
                Close
              </button>
            </div>
            {children}
          </div>
        </dialog>
      ) : null}
    </DrawerClose.Provider>
  );
}
