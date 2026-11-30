import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const cookieErrors = new WeakMap<SupabaseClient, { message: string }>();

function readEnv(name: string) {
  return (process.env[name] || "").trim();
}

export function cookieWriteError(client: SupabaseClient) {
  return cookieErrors.get(client)?.message || "";
}

export async function createSupabaseServer(options?: { reportCookieErrors?: boolean }) {
  const cookieStore = await cookies();
  const url = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const key = readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!url || !key) return null;
  const holder = { message: "" };
  const client = createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch (error) {
          holder.message = error instanceof Error ? error.message : "cookie write failed";
          if (options?.reportCookieErrors) console.error("admin auth cookie", holder.message);
        }
      },
    },
  });
  cookieErrors.set(client, holder);
  return client;
}
