import { cookies } from "next/headers";
import { Suspense } from "react";
import { PasskeyRegister } from "@/components/admin/PasskeyRegister";
import { PasswordFields } from "@/components/admin/PasswordFields";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { PageHeading, ReadOnlyField, ReadOnlyGrid, RecordCard, RecordGrid } from "@/components/admin/fields";
import { Warning } from "@/components/admin/ui";
import { changePassword } from "@/lib/admin/actions";
import { dismissPasskeyPrompt, revokeDevice, revokePasskey } from "@/lib/admin/auth-actions";
import { PROMPT_COOKIE } from "@/lib/admin/cookies";
import { formatStamp } from "@/lib/admin/dates";
import { requireAdmin } from "@/lib/admin/guard";
import { adminPath } from "@/lib/admin/path";
import { loadSecurity } from "@/lib/admin/security";

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading your account…</p>}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const session = await requireAdmin();
  const security = await loadSecurity(session.userId, session.preview);
  const jar = await cookies();
  const prompt = session.preview || jar.get(PROMPT_COOKIE)?.value === "1";
  return (
    <>
      {prompt ? (
        <div className="mb-4 rounded-xl border border-sun/50 bg-sun/10 px-3 py-2 text-sm leading-5">
          <p>This sign-in used a password from a device that is not remembered. Add a passkey for this browser.</p>
          {session.preview ? null : (
            <form action={dismissPasskeyPrompt} className="mt-2">
              <button type="submit" className="text-xs text-sun underline decoration-sun underline-offset-4">
                Dismiss
              </button>
            </form>
          )}
        </div>
      ) : null}
      <PageHeading
        title="Account"
        lede="This password is for the admin area only."
        action={
          <EditDrawer title="Change password">
            <PasswordFields action={changePassword} submitLabel="Update password" />
          </EditDrawer>
        }
      />
      <RecordCard>
        <ReadOnlyGrid>
          <ReadOnlyField label="Email" value={session.email} />
          <ReadOnlyField label="Password" value="Hidden" />
        </ReadOnlyGrid>
      </RecordCard>

      <h2 className="mb-1 mt-6 font-display text-xl leading-none">Passkeys</h2>
      <p className="mb-3 text-sm leading-5 text-muted">A passkey lets this browser sign in without the password.</p>
      <PasskeyRegister optionsPath={adminPath("/account/passkey/options")} verifyPath={adminPath("/account/passkey/verify")} />
      <Warning message={security.warning} />
      {security.passkeys.length ? (
        <RecordGrid>
          {security.passkeys.map((row) => (
            <RecordCard key={row.id}>
              <ReadOnlyGrid>
                <ReadOnlyField label="Device" value={row.device_name || "Passkey"} />
                <ReadOnlyField label="Added" value={formatStamp(row.created_at)} />
                <ReadOnlyField label="Last used" value={formatStamp(row.last_used_at)} />
              </ReadOnlyGrid>
              <div className="mt-3">
                <AdminForm action={revokePasskey} tone="danger" compact confirmText="Remove this passkey?" submitLabel="Revoke">
                  <input type="hidden" name="id" value={row.id} />
                </AdminForm>
              </div>
            </RecordCard>
          ))}
        </RecordGrid>
      ) : (
        <p className="text-sm text-muted">No passkeys yet.</p>
      )}

      <h2 className="mb-1 mt-6 font-display text-xl leading-none">Remembered devices</h2>
      <p className="mb-3 text-sm leading-5 text-muted">A password sign-in can remember this browser for 30 days.</p>
      {security.devices.length ? (
        <RecordGrid>
          {security.devices.map((row) => (
            <RecordCard key={row.id}>
              <ReadOnlyGrid>
                <ReadOnlyField label="Device" value={row.label} />
                <ReadOnlyField label="Added" value={formatStamp(row.created_at)} />
                <ReadOnlyField label="Last used" value={formatStamp(row.last_used_at)} />
                <ReadOnlyField label="Expires" value={formatStamp(row.expires_at)} />
              </ReadOnlyGrid>
              <div className="mt-3">
                <AdminForm action={revokeDevice} tone="danger" compact confirmText="Forget this device?" submitLabel="Revoke">
                  <input type="hidden" name="id" value={row.id} />
                </AdminForm>
              </div>
            </RecordCard>
          ))}
        </RecordGrid>
      ) : (
        <p className="text-sm text-muted">No remembered devices.</p>
      )}
    </>
  );
}
