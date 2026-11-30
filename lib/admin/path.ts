const INTERNAL = "/admin";

function envValue(name: string) {
  return (process.env[name] || "").trim();
}

/** Public admin prefix. Defaults to /admin. Read at request time so a later env change can move it. */
export function adminBasePath() {
  const raw = envValue("ADMIN_BASE_PATH") || INTERNAL;
  if (!/^\/[A-Za-z0-9][A-Za-z0-9/_-]{0,79}$/.test(raw)) return INTERNAL;
  const path = raw.replace(/\/+$/, "");
  if (!path || path === "/" || path.includes("//") || path.split("/").includes("..")) return INTERNAL;
  return path;
}

export function adminPath(suffix = "") {
  const base = adminBasePath();
  if (!suffix || suffix === "/") return base;
  const clean = suffix.startsWith("/") ? suffix : `/${suffix}`;
  return `${base}${clean}`;
}

export function isPublicAdminPath(pathname: string, base = adminBasePath()) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function isInternalAdminPath(pathname: string) {
  return pathname === INTERNAL || pathname.startsWith(`${INTERNAL}/`);
}

export function toInternalAdminPath(pathname: string, base = adminBasePath()) {
  if (base === INTERNAL) return pathname;
  if (pathname === base) return INTERNAL;
  if (pathname.startsWith(`${base}/`)) return `${INTERNAL}${pathname.slice(base.length)}`;
  return pathname;
}

export function toPublicAdminPath(value: string) {
  const hash = value.indexOf("#");
  const withoutHash = hash === -1 ? value : value.slice(0, hash);
  const queryAt = withoutHash.indexOf("?");
  const path = queryAt === -1 ? withoutHash : withoutHash.slice(0, queryAt);
  const rest = queryAt === -1 ? "" : withoutHash.slice(queryAt);
  const base = adminBasePath();
  let next = path;
  if (path === INTERNAL) next = base;
  else if (path.startsWith(`${INTERNAL}/`)) next = `${base}${path.slice(INTERNAL.length)}`;
  return `${next}${rest}`;
}

export function isUnderAdmin(value: string) {
  if (!value || value.length > 200) return false;
  const path = value.split("#")[0].split("?")[0];
  if (!/^\/[A-Za-z0-9/_-]+$/.test(path) || path.includes("//") || path.split("/").includes("..")) return false;
  const base = adminBasePath();
  return isPublicAdminPath(path, base) || isInternalAdminPath(path);
}
