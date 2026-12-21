import type { ReactNode } from "react";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { AdminField, AdminFields } from "@/components/admin/fields";
import { saveClient } from "@/lib/admin/actions";
import { clientKey } from "@/lib/admin/clients";

type Person = { name: string; phone?: string | null; email?: string | null };

const pencilClass = "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-white/10 hover:text-sun";

// Opens "Edit client" from anywhere a client shows. Pass children (their name) to make the name and pencil one button.
export function EditClientDrawer({ client, profile = false, nameClass, children }: { client: Person; profile?: boolean; nameClass?: string; children?: ReactNode }) {
  return (
    <EditDrawer
      title="Edit client"
      trigger={children ? <>{children}<Pencil /></> : <Pencil />}
      triggerClass={children ? `inline-flex items-center gap-2 text-left hover:text-sun ${nameClass ?? ""}` : pencilClass}
      label={children ? undefined : `Edit ${client.name || "client"}`}
    >
      <AdminForm action={saveClient}>
        <p className="text-sm leading-5 text-muted">Changes their name, phone and email on every visit and care plan, and on their sign-in account.</p>
        <input type="hidden" name="key" value={clientKey(client)} />
        {profile ? <input type="hidden" name="profile" value="1" /> : null}
        <AdminFields>
          <AdminField label="Client name" name="client_name" span={3} required autoComplete="off" defaultValue={client.name} />
          <AdminField label="Phone" name="client_phone" type="tel" inputMode="tel" span={3} defaultValue={client.phone} />
          <AdminField label="Email" name="client_email" type="email" inputMode="email" span={3} defaultValue={client.email} />
        </AdminFields>
      </AdminForm>
    </EditDrawer>
  );
}

function Pencil() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" />
      <path d="M11.5 5.5l3 3" />
    </svg>
  );
}
