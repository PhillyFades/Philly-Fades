import { createServiceRole } from "@/lib/admin/service";

const EMAIL = "mike@phillyfades.com";

export async function POST(request: Request) {
  const expected = process.env.ADMIN_SETUP_TOKEN?.trim();
  const provided = request.headers.get("x-setup-token")?.trim();
  if (!expected || !provided || provided !== expected) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (email !== EMAIL || password.length < 8) {
    return Response.json({ ok: false, message: "That account cannot be set here." }, { status: 400 });
  }

  const supabase = createServiceRole();
  if (!supabase) return Response.json({ ok: false, message: "Supabase is not configured." }, { status: 503 });

  const listed = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listed.error) return Response.json({ ok: false, message: listed.error.message }, { status: 500 });
  const existing = listed.data.users.find((user) => user.email?.toLowerCase() === email);
  const saved = existing
    ? await supabase.auth.admin.updateUserById(existing.id, { password, email_confirm: true })
    : await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (saved.error || !saved.data.user) {
    return Response.json({ ok: false, message: saved.error?.message || "The account was not saved." }, { status: 500 });
  }

  const row = await supabase.from("admin_users").upsert({
    user_id: saved.data.user.id,
    email,
    role: "owner",
  });
  if (row.error) return Response.json({ ok: false, message: row.error.message }, { status: 500 });
  return Response.json({ ok: true });
}
