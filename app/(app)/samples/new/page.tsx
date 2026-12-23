import { redirect } from 'next/navigation';
import { requireProfile } from '@/lib/session';
import SampleForm from '@/components/SampleForm';

export default async function NewSamplePage() {
  const { supabase, profile } = await requireProfile();
  if (profile.role === 'lab') redirect('/lab');
  if (profile.role === 'viewer') redirect('/samples');

  const [products, lines, stages, types, inspectors, testFields, specs] = await Promise.all([
    supabase.from('products').select('id, name_ar, name_en').eq('is_active', true).order('name_ar'),
    supabase.from('production_lines').select('id, name_ar, name_en').eq('is_active', true).order('name_ar'),
    supabase.from('production_stages').select('id, name_ar, name_en').eq('is_active', true).order('sort_order'),
    supabase.from('sample_types').select('id, name_ar, name_en').eq('is_active', true).order('name_ar'),
    supabase.from('profiles').select('id, full_name').in('role', ['admin', 'inspector']).eq('is_active', true).order('full_name'),
    supabase.from('test_fields').select('id, code, name_ar, name_en, unit').eq('is_active', true).order('sort_order'),
    supabase.from('quality_specifications').select('product_id, test_field_id, min_value, max_value').eq('is_active', true),
  ]);

  return (
    <SampleForm
      me={{ id: profile.id, role: profile.role }}
      products={products.data ?? []}
      lines={lines.data ?? []}
      stages={stages.data ?? []}
      types={types.data ?? []}
      inspectors={inspectors.data ?? []}
      testFields={testFields.data ?? []}
      specs={specs.data ?? []}
    />
  );
}
