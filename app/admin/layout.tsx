import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-ui min-h-screen bg-[#f4f1ea] text-[#1c1915]">{children}</div>;
}
