'use client';

import { useState } from 'react';
import { useLang } from '../LangProvider';
import LookupManager, { type Col } from './LookupManager';
import ProductsManager from './ProductsManager';

const nameCols: Col[] = [
  { key: 'name_ar', label: 'name_ar', type: 'text', required: true },
  { key: 'name_en', label: 'name_en', type: 'text', ltr: true },
];

const fieldCols: Col[] = [
  { key: 'code', label: 'code_col', type: 'text', required: true, ltr: true },
  { key: 'name_ar', label: 'name_ar', type: 'text', required: true },
  { key: 'name_en', label: 'name_en', type: 'text', ltr: true },
  { key: 'unit', label: 'unit', type: 'text', ltr: true },
  { key: 'decimals', label: 'decimals', type: 'number' },
  { key: 'recheck_tolerance', label: 'tolerance', type: 'number' },
  { key: 'sort_order', label: 'sort_order', type: 'number' },
];

const labFieldCols: Col[] = [
  { key: 'code', label: 'code_col', type: 'text', required: true, ltr: true },
  { key: 'name_ar', label: 'name_ar', type: 'text', required: true },
  { key: 'name_en', label: 'name_en', type: 'text', ltr: true },
  { key: 'unit', label: 'unit', type: 'text', ltr: true },
  { key: 'spec_min', label: 'spec_min_col', type: 'number' },
  { key: 'spec_max', label: 'spec_max_col', type: 'number' },
  { key: 'decimals', label: 'decimals', type: 'number' },
  { key: 'sort_order', label: 'sort_order', type: 'number' },
];

const stageCols: Col[] = [
  { key: 'code', label: 'code_col', type: 'text', required: true, ltr: true },
  ...nameCols,
  { key: 'sort_order', label: 'sort_order', type: 'number' },
];

export default function SettingsTabs({ data, meId }: { data: any; meId: string }) {
  const { t } = useLang();
  const tabs = [
    ['products', 'tab_products'],
    ['fields', 'tab_fields'],
    ['lines', 'tab_lines'],
    ['types', 'tab_types'],
    ['stages', 'tab_stages'],
    ['lab', 'lab_tab'],
  ] as const;
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('products');

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === k ? 'bg-brand-500 font-semibold text-slate-900' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'}`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {tab === 'products' && <ProductsManager products={data.products} fields={data.activeFields} specs={data.specs} meId={meId} />}
      {tab === 'fields' && <LookupManager table="test_fields" cols={fieldCols} rows={data.fields} defaults={{ decimals: 2, sort_order: (data.fields.length + 1) * 10 }} />}
      {tab === 'lab' && <LookupManager table="lab_test_fields" cols={labFieldCols} rows={data.labFields} defaults={{ decimals: 2, sort_order: (data.labFields.length + 1) * 10 }} />}
      {tab === 'lines' && <LookupManager table="production_lines" cols={nameCols} rows={data.lines} />}
      {tab === 'types' && <LookupManager table="sample_types" cols={nameCols} rows={data.types} />}
      {tab === 'stages' && <LookupManager table="production_stages" cols={stageCols} rows={data.stages} defaults={{ sort_order: (data.stages.length + 1) * 10 }} />}
    </div>
  );
}
