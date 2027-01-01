import { cookies } from "next/headers";
import { Suspense } from "react";
import { PasskeyRegister } from "@/components/admin/PasskeyRegister";
import { PasswordFields } from "@/components/admin/PasswordFields";
import { AdminForm } from "@/components/admin/Form";
import { EditDrawer } from "@/components/admin/drawer";
import { PageHeading, ReadOnlyField, ReadOnlyGrid, RecordCard, RecordGrid } from "@/components/admin/fields";
import { Notice, Warning } from "@/components/admin/ui";
import { changePassword } from "@/lib/admin/actions";
import { disconnectGoogle, dismissPasskeyPrompt, revokeDevice, revokePasskey } from "@/lib/admin/auth-actions";
import { PROMPT_COOKIE } from "@/lib/admin/cookies";
import { formatStamp } from "@/lib/admin/dates";
import { requireAdmin } from "@/lib/admin/guard";
import { adminPath } from "@/lib/admin/path";
import { loadSecurity } from "@/lib/admin/security";
import { readGoogleConnection } from "@/lib/google";

type Search = Promise<{ google?: string }>;

const googleMessages: Record<string, string> = {
  connected: "Google is connected. New and changed visits now go on the calendar, and clients get their emails.",
  cancelled: "Google was not connected because the Google screen was closed or declined.",
  expired: "That Google sign-in expired. Press Connect Google again.",
  failed: "Google did not connect. Press Connect Google again, and allow both Calendar and Gmail.",
  "not-configured": "Google cannot connect until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set in Vercel.",
};

export default function AccountPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading your account…</p>}>
      <Account searchParams={searchParams} />
    </Suspense>
  );
}

async function Account({ searchParams }: { searchParams: Search }) {
  const session = await requireAdmin();
  const [security, google, { google: googleResult }] = await Promise.all([
    loadSecurity(session.userId, session.preview),
    session.preview ? null : readGoogleConnection(),
    searchParams,
  ]);
  const googleEnvToken = Boolean(process.env.GOOGLE_REFRESH_TOKEN?.trim());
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
          <EditDrawer title="Change password" trigger="Change password">
            <PasswordFields action={changePassword} submitLabel="Update password" />
          </EditDrawer>
        }
      />
      <RecordCard>
        <ReadOnlyGrid>
          <ReadOnlyField label="Email" value={session.email} wide />
        </ReadOnlyGrid>
      </RecordCard>

      <h2 className="mb-1 mt-6 font-display text-xl leading-none">Google Calendar and Gmail</h2>
      <p className="mb-3 text-sm leading-5 text-muted">Puts visits on the desk calendar and sends clients their confirmation emails from the desk Gmail.</p>
      {googleResult && googleMessages[googleResult] ? <Notice tone={googleResult === "connected" ? "plain" : "attention"}>{googleMessages[googleResult]}</Notice> : null}
      <RecordCard>
        <ReadOnlyGrid>
          <ReadOnlyField label="Status" value={google || googleEnvToken ? "Connected" : "Not connected"} />
          {google ? <ReadOnlyField label="Account" value={google.email || "Google account"} /> : null}
          {google ? <ReadOnlyField label="Connected" value={formatStamp(google.connected_at)} /> : null}
          {googleEnvToken && !google ? <ReadOnlyField label="Account" value="Set in Vercel (GOOGLE_REFRESH_TOKEN)" /> : null}
          {google?.last_error ? <ReadOnlyField wide label={`Last problem, ${formatStamp(google.last_error_at)}`} value={<span className="text-[#ffb547]">{google.last_error}</span>} /> : null}
        </ReadOnlyGrid>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a href={adminPath("/google/start")} className="inline-flex h-9 items-center rounded-full bg-sun px-4 text-sm font-semibold text-ink hover:bg-[#ffd633]">
            {google ? "Reconnect Google" : "Connect Google"}
          </a>
          {google ? (
            <AdminForm action={disconnectGoogle} tone="danger" compact confirmText="Disconnect Google? Visits will stop reaching the calendar and clients will get no email." submitLabel="Disconnect">{null}</AdminForm>
          ) : null}
        </div>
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
                <ReadOnlyField label="Last used" value={row.last_used_at ? formatStamp(row.last_used_at) : "Not yet"} />
              </ReadOnlyGrid>
              <div className="mt-3">
                <AdminForm action={revokePasskey} tone="danger" compact confirmText={`Remove the passkey for ${row.device_name || "this device"}? That browser will sign in with the password instead.`} submitLabel="Revoke">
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
                <ReadOnlyField label="Last used" value={row.last_used_at ? formatStamp(row.last_used_at) : "Not yet"} />
                <ReadOnlyField label="Expires" value={formatStamp(row.expires_at)} />
              </ReadOnlyGrid>
              <div className="mt-3">
                <AdminForm action={revokeDevice} tone="danger" compact confirmText={`Forget ${row.label}?`} submitLabel="Revoke">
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
