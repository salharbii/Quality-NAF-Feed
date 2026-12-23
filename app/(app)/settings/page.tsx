import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang';
import { tr } from '@/lib/i18n';
import { requireProfile } from '@/lib/session';
import SettingsTabs from '@/components/settings/SettingsTabs';

export default async function SettingsPage() {
  const lang = getLang();
  const t = (k: string) => tr(lang, k);
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin') redirect('/');

  const [products, fields, lines, types, stages, specs, labFields] = await Promise.all([
    supabase.from('products').select('*').order('created_at'),
    supabase.from('test_fields').select('*').order('sort_order'),
    supabase.from('production_lines').select('*').order('created_at'),
    supabase.from('sample_types').select('*').order('name_ar'),
    supabase.from('production_stages').select('*').order('sort_order'),
    supabase.from('quality_specifications').select('product_id, test_field_id, min_value, max_value, is_active'),
    supabase.from('lab_test_fields').select('*').order('sort_order'),
  ]);

  const data = {
    products: products.data ?? [],
    fields: fields.data ?? [],
    activeFields: (fields.data ?? []).filter((f: any) => f.is_active),
    lines: lines.data ?? [],
    types: types.data ?? [],
    stages: stages.data ?? [],
    specs: specs.data ?? [],
    labFields: labFields.data ?? [],
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-bold">{t('settings')}</h1>
        <p className="text-sm text-slate-600">{t('settings_hint')}</p>
      </div>
      <SettingsTabs data={data} meId={profile.id} />
    </div>
  );
}
