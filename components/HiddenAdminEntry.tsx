"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

export function HiddenAdminEntry({ href, children }: { href: string; children: ReactNode }) {
  const timer = useRef<number | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);

  function clear() {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
    origin.current = null;
  }

  function down(event: PointerEvent<HTMLSpanElement>) {
    if (event.button !== 0) return;
    clear();
    origin.current = { x: event.clientX, y: event.clientY };
    timer.current = window.setTimeout(() => {
      window.location.assign(href);
    }, 1500);
  }

  function move(event: PointerEvent<HTMLSpanElement>) {
    if (!origin.current) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    if (dx * dx + dy * dy > 36) clear();
  }

  return (
    <span
      onPointerDown={down}
      onPointerUp={clear}
      onPointerCancel={clear}
      onPointerLeave={clear}
      onPointerMove={move}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      className="inline-flex cursor-default select-none"
      style={{ WebkitTouchCallout: "none" }}
    >
      {children}
    </span>
  );
}
