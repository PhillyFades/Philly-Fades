const WINDOW_MS = 15 * 60 * 1000;
const MEMORY_MS = 24 * 60 * 60 * 1000;
const MAX_LOCK_MS = 4 * 60 * 60 * 1000;

export type AttemptStamp = { created_at: string };

/**
 * Five failures inside 15 minutes locks the caller.
 * Further failures in the same 24 hours double that lock, up to four hours.
 */
export function isLocked(failures: AttemptStamp[], now = Date.now()) {
  const recent = failures.filter((row) => {
    const at = Date.parse(row.created_at);
    return Number.isFinite(at) && now - at < MEMORY_MS;
  });
  if (recent.length < 5) return false;
  const latest = Math.max(...recent.map((row) => Date.parse(row.created_at)));
  const steps = Math.min(4, Math.floor((recent.length - 5) / 5));
  const lockMs = Math.min(MAX_LOCK_MS, WINDOW_MS * 2 ** steps);
  return now - latest < lockMs;
}
