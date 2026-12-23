import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';

export type Profile = {
  id: string;
  full_name: string;
  role: 'admin' | 'inspector' | 'viewer' | 'lab';
  is_active: boolean;
};

// معرّف المستخدم من الـJWT المحفوظ في الكوكي دون رحلة شبكة إلى Supabase.
// الأمان لا يعتمد على هذا: كل الاستعلامات تمر عبر RLS ويتحقق Supabase من الـJWT عند كل طلب.
export function userIdFromToken(token: string | undefined): string | null {
  try {
    const part = token?.split('.')[1];
    if (!part) return null;
    const json = Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    return JSON.parse(json).sub ?? null;
  } catch {
    return null;
  }
}

// cache(): الـlayout والصفحة يشتركان في نتيجة واحدة بدل تكرار الاستعلام
export const requireProfile = cache(async () => {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const uid = userIdFromToken(session?.access_token);
  if (!uid) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role, is_active')
    .eq('id', uid)
    .maybeSingle();

  if (!profile || !profile.is_active) redirect('/login?e=inactive');
  return { supabase, profile: profile as Profile };
});
