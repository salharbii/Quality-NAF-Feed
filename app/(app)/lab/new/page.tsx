import { redirect } from 'next/navigation';
import { requireProfile } from '@/lib/session';
import LabSampleForm from '@/components/LabSampleForm';

export default async function NewLabSamplePage() {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== 'admin' && profile.role !== 'lab') redirect('/');

  const [products, fields] = await Promise.all([
    supabase.from('products').select('id, name_ar, name_en').eq('is_active', true).order('name_ar'),
    supabase.from('lab_test_fields').select('id, code, name_ar, name_en, unit, spec_min, spec_max').eq('is_active', true).order('sort_order'),
  ]);

  return <LabSampleForm products={products.data ?? []} fields={fields.data ?? []} meId={profile.id} />;
}
