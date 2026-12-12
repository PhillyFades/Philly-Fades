import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-ui min-h-screen bg-ink text-[#f5f3ee]">{children}</div>;
}
