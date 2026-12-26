import { Plus, Tags, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { formatNaira, FEE_TYPE_LABELS } from '@/lib/portal/utils';
import { createFeeCategoryAction, deleteFeeCategoryAction, updateFeeCategoryAction } from '@/actions/portal/fees';
import type { FeeCategory } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function CategoryFields({ item, classes, idPrefix }: { item?: FeeCategory; classes: { name: string }[]; idPrefix: string }) {
  return (
    <>
      <datalist id="classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Field label="Fee name *" htmlFor={`${idPrefix}-name`}>
          <input inputMode="text" id={`${idPrefix}-name`} name="name" defaultValue={item?.name ?? ''} required maxLength={120} className="admin-input" placeholder="e.g. First Term Tuition" />
        </Field>
        <Field label="Fee type *" htmlFor={`${idPrefix}-type`}>
          <select id={`${idPrefix}-type`} name="category_type" defaultValue={item?.category_type ?? 'tuition'} className="admin-input">
            {Object.entries(FEE_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Amount (₦) *" htmlFor={`${idPrefix}-amount`}>
          <input inputMode="decimal" id={`${idPrefix}-amount`} name="amount" type="number" min={0} step="0.01" defaultValue={item?.amount ?? ''} required className="admin-input" placeholder="0.00" />
        </Field>
        <Field label="Applies to class" htmlFor={`${idPrefix}-class`} hint="Leave blank to apply this fee to every class.">
          <input inputMode="text" id={`${idPrefix}-class`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} className="admin-input" placeholder="All classes" />
        </Field>
        <Field label="Result fee gate (%)" htmlFor={`${idPrefix}-gate`} hint="Optional per-fee gate. 0 means no extra gate from this category.">
          <input inputMode="decimal" id={`${idPrefix}-gate`} name="result_gate_percent" type="number" min={0} max={100} defaultValue={item?.result_gate_percent ?? 0} className="admin-input" />
        </Field>
        <Field label="Description" htmlFor={`${idPrefix}-desc`}>
          <input inputMode="text" id={`${idPrefix}-desc`} name="description" defaultValue={item?.description ?? ''} maxLength={300} className="admin-input" placeholder="What this fee covers" />
        </Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-700">
        <input type="checkbox" name="is_active" defaultChecked={item?.is_active ?? true} className="h-4 w-4 accent-brand-blue" /> Active (included in students’ billed fees)
      </label>
    </>
  );
}

export default async function FeeCategoriesPage() {
  const session = await requirePortal('fee-categories');
  const canEdit = canManage(session.profile.role, 'fee-categories');
  const supabase = await getPortalClient();
  const [{ data }, { classes }] = await Promise.all([
    supabase.from('fee_categories').select('*').order('created_at', { ascending: true }),
    getAcademicOptions(supabase),
  ]);
  const categories = (data ?? []) as FeeCategory[];
  const active = categories.filter((c) => c.is_active);
  const totalPerClass = active.filter((c) => !c.class_name).reduce((sum, c) => sum + Number(c.amount), 0);

  return (
    <div>
      <PortalPageHeader
        title="Fee categories"
        description={canEdit ? 'Define the fees your school bills. Active categories are added together to calculate each student’s expected fees.' : 'View the fees configured for the school. Only the accountant and school administrators can change fee categories.'}
      />

      <div className="mb-5"><Notice tone="blue">A student’s billed fees are the sum of active categories that apply to all classes or to the student’s class. Payments are recorded against these categories on the Fees &amp; payments page. School-wide categories currently total <strong>{formatNaira(totalPerClass)}</strong>.</Notice></div>

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={categories.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Add a fee category
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            <ActionForm action={createFeeCategoryAction} submitLabel="Add fee category" resetOnSuccess>
              <CategoryFields classes={classes} idPrefix="new-fee" />
            </ActionForm>
          </div>
        </details>
      ) : null}

      {categories.length === 0 ? (
        <Panel><EmptyState icon={<Tags className="h-5 w-5" />} title="No fee categories yet" description={canEdit ? 'Add your first fee category above. Families will see their balances once categories are active.' : 'The school has not configured fees yet.'} /></Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {categories.map((item) => (
            <article key={item.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-bold text-slate-900">{item.name}</h2>
                    <Badge tone={item.is_active ? 'green' : 'slate'}>{item.is_active ? 'Active' : 'Inactive'}</Badge>
                    <Badge tone="blue">{FEE_TYPE_LABELS[item.category_type] ?? item.category_type}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{item.class_name ? `Applies to ${item.class_name}` : 'Applies to all classes'}{item.result_gate_percent > 0 ? ` · ${item.result_gate_percent}% result gate` : ''}</p>
                  {item.description ? <p className="mt-2 text-xs leading-5 text-slate-600">{item.description}</p> : null}
                </div>
                <p className="shrink-0 font-heading text-xl font-bold text-brand-blue">{formatNaira(item.amount)}</p>
              </div>

              {canEdit ? (
                <details className="mt-4 border-t border-slate-100 pt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this fee</summary>
                  <div className="mt-4">
                    <ActionForm action={updateFeeCategoryAction} submitLabel="Save fee category">
                      <input type="hidden" name="id" value={item.id} />
                      <CategoryFields item={item} classes={classes} idPrefix={`fee-${item.id}`} />
                    </ActionForm>
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <ActionForm action={deleteFeeCategoryAction} submitLabel="Delete fee category" confirmText={`Delete "${item.name}"? Recorded payments that used this category will keep their amounts but lose the category link.`} submitClassName={deleteButton}>
                        <input type="hidden" name="id" value={item.id} />
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionForm>
                    </div>
                  </div>
                </details>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
