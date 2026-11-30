import { createHmac, timingSafeEqual } from "crypto";

const DEVICE_MS = 30 * 24 * 60 * 60 * 1000;

export function deviceSecret() {
  const secret = (process.env["ADMIN_DEVICE_SECRET"] || "").trim();
  if (secret.length < 16) return null;
  return secret;
}

export function deviceLifetimeMs() {
  return DEVICE_MS;
}

export function signDevice(id: string, exp: number) {
  const secret = deviceSecret();
  if (!secret) return null;
  const payload = Buffer.from(JSON.stringify({ id, exp })).toString("base64url");
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function readDevice(value: string | undefined | null) {
  const secret = deviceSecret();
  if (!secret || !value) return null;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { id?: unknown; exp?: unknown };
    if (typeof data.id !== "string" || !/^[0-9a-f-]{36}$/i.test(data.id)) return null;
    if (typeof data.exp !== "number" || !Number.isFinite(data.exp) || data.exp < Date.now()) return null;
    return { id: data.id, exp: data.exp };
  } catch {
    return null;
  }
}

export function deviceLabel(userAgent: string) {
  const os = /iPhone|iPad/.test(userAgent)
    ? "iPhone or iPad"
    : /Android/.test(userAgent)
      ? "Android"
      : /Mac OS/.test(userAgent)
        ? "Mac"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "this browser";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Safari\//.test(userAgent) && !/Chrome\//.test(userAgent)
        ? "Safari"
        : /Firefox\//.test(userAgent)
          ? "Firefox"
          : "";
  return (browser ? `${browser} on ${os}` : os).slice(0, 80);
}
