import { adminPreviewEnabled } from "@/lib/admin/guard";
import { createServiceRole } from "@/lib/admin/service";
import { deviceLifetimeMs, readDevice } from "@/lib/admin/device-cookie";

export type PasskeyItem = {
  id: string;
  device_name: string;
  created_at: string;
  last_used_at: string | null;
};

export type DeviceItem = {
  id: string;
  label: string;
  created_at: string;
  last_used_at: string | null;
  expires_at: string;
};

const previewPasskeys: PasskeyItem[] = [
  {
    id: "p1000000-0000-4000-8000-000000000001",
    device_name: "Chrome on Mac",
    created_at: "2026-11-20T15:00:00.000Z",
    last_used_at: "2026-11-28T18:00:00.000Z",
  },
  {
    id: "p1000000-0000-4000-8000-000000000002",
    device_name: "Safari on iPhone or iPad",
    created_at: "2026-11-22T15:00:00.000Z",
    last_used_at: null,
  },
];

const previewDevices: DeviceItem[] = [
  {
    id: "d1000000-0000-4000-8000-000000000001",
    label: "Office laptop",
    created_at: "2026-11-18T15:00:00.000Z",
    last_used_at: "2026-11-29T14:00:00.000Z",
    expires_at: "2026-12-18T15:00:00.000Z",
  },
  {
    id: "d1000000-0000-4000-8000-000000000002",
    label: "Chrome on Windows",
    created_at: "2026-11-25T15:00:00.000Z",
    last_used_at: "2026-11-27T16:00:00.000Z",
    expires_at: "2026-12-25T15:00:00.000Z",
  },
];

export async function loadSecurity(userId: string | null, preview: boolean) {
  if (preview || adminPreviewEnabled()) return { passkeys: previewPasskeys, devices: previewDevices, warning: null };
  const service = createServiceRole();
  if (!service || !userId) {
    return { passkeys: [] as PasskeyItem[], devices: [] as DeviceItem[], warning: "Passkeys need the service role key on the server." };
  }
  const [passkeys, devices] = await Promise.all([
    service.from("admin_passkeys").select("id, device_name, created_at, last_used_at").eq("user_id", userId).order("created_at", { ascending: false }),
    service
      .from("admin_trusted_devices")
      .select("id, label, created_at, last_used_at, expires_at")
      .eq("user_id", userId)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
  ]);
  const missing = passkeys.error?.message || devices.error?.message;
  return {
    passkeys: (passkeys.data ?? []) as PasskeyItem[],
    devices: (devices.data ?? []) as DeviceItem[],
    warning: missing ? "Apply the passkey migration, then refresh this page." : null,
  };
}

export async function matchingTrustedDevice(userId: string, cookieValue: string | undefined) {
  const parsed = readDevice(cookieValue);
  if (!parsed) return null;
  const service = createServiceRole();
  if (!service) return null;
  const found = await service
    .from("admin_trusted_devices")
    .select("id, expires_at, revoked_at")
    .eq("id", parsed.id)
    .eq("user_id", userId)
    .maybeSingle();
  const row = found.data;
  if (found.error || !row || row.revoked_at || Date.parse(row.expires_at) < Date.now()) return null;
  await service.from("admin_trusted_devices").update({ last_used_at: new Date().toISOString() }).eq("id", row.id);
  return row.id as string;
}

export async function rememberDevice(userId: string, userAgent: string, label: string) {
  const service = createServiceRole();
  if (!service) return null;
  const expires = new Date(Date.now() + deviceLifetimeMs());
  const inserted = await service
    .from("admin_trusted_devices")
    .insert({
      user_id: userId,
      label: label.slice(0, 80),
      user_agent: userAgent.slice(0, 200),
      expires_at: expires.toISOString(),
    })
    .select("id")
    .single();
  if (inserted.error || !inserted.data) {
    console.error("trusted device", inserted.error?.message);
    return null;
  }
  return { id: inserted.data.id as string, exp: expires.getTime() };
}
