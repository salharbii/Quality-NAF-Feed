import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { userIdFromToken } from '@/lib/session';
import { toEmail, USERNAME_RE } from '@/lib/admin';

export const dynamic = 'force-dynamic';

// يتأكد أن المتصل مدير فعّال (RLS يرفض أي JWT مزوّر عند قراءة الملف الشخصي)
async function guard() {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const uid = userIdFromToken(session?.access_token);
  if (!uid) return null;
  const { data: me } = await supabase.from('profiles').select('role, is_active').eq('id', uid).maybeSingle();
  return me && me.role === 'admin' && me.is_active ? uid : null;
}

function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

const fail = (error: string, status: number, code?: string) => NextResponse.json({ error, code }, { status });

// إنشاء مستخدم جديد
export async function POST(req: Request) {
  if (!(await guard())) return fail('forbidden', 403);
  const admin = adminClient();
  if (!admin) return fail('service key missing', 501, 'no_service_key');

  const b = await req.json().catch(() => ({}));
  const username = String(b.username ?? '').trim().toLowerCase();
  const password = String(b.password ?? '');
  const fullName = String(b.full_name ?? '').trim();
  const role = ['admin', 'inspector', 'viewer', 'lab'].includes(b.role) ? b.role : 'viewer';
  const isEmail = username.includes('@');

  if (!fullName) return fail('full_name required', 400, 'full_name');
  if (!isEmail && !USERNAME_RE.test(username)) return fail('bad username', 400, 'bad_username');
  if (password.length < 8) return fail('password too short', 400, 'pw_min');

  const email = toEmail(username);
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? '');
    return fail(error?.message ?? 'create failed', taken ? 409 : 400, taken ? 'taken' : undefined);
  }

  // الـtrigger أنشأ الملف الشخصي كـمشاهد؛ نكمل بياناته
  const { error: pErr } = await admin
    .from('profiles')
    .update({
      full_name: fullName,
      role,
      email,
      employee_no: String(b.employee_no ?? '').trim() || null,
      job_title: String(b.job_title ?? '').trim() || null,
      is_active: true,
    })
    .eq('id', data.user.id);
  if (pErr) return fail(`account created but profile update failed: ${pErr.message}`, 500);

  return NextResponse.json({ ok: true, id: data.user.id, username: isEmail ? email : username });
}

// تغيير كلمة مرور مستخدم
export async function PATCH(req: Request) {
  if (!(await guard())) return fail('forbidden', 403);
  const admin = adminClient();
  if (!admin) return fail('service key missing', 501, 'no_service_key');

  const b = await req.json().catch(() => ({}));
  const id = String(b.id ?? '');
  const password = String(b.password ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('bad id', 400);
  if (password.length < 8) return fail('password too short', 400, 'pw_min');

  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) return fail(error.message, 400);
  return NextResponse.json({ ok: true });
}
