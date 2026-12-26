import { CalendarCog, GraduationCap, Plus, Save, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { getAcademicOptions } from '@/lib/portal/data';
import { getPortalClient } from '@/lib/portal/scoped-client';
import {
  createClassAction,
  createSubjectAction,
  deleteClassAction,
  deleteSubjectAction,
  savePortalSettingsAction,
  updateClassAction,
  updateSubjectAction,
} from '@/actions/portal/academics';

export const dynamic = 'force-dynamic';

const TERMS = ['First Term', 'Second Term', 'Third Term'];
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

export default async function AcademicsPage() {
  await requirePortal('academics');
  const supabase = await getPortalClient();
  const { classes, subjects, settings } = await getAcademicOptions(supabase);

  return (
    <div>
      <PortalPageHeader
        title="Academic settings"
        description="Configure the session, term, classes and subjects used across the portal. Classes are configurable — add only the classes your school actually runs."
      />

      <Panel title="Session & result settings" description="These values appear on results, fees and forms across the portal." className="mb-6">
        <ActionForm action={savePortalSettingsAction} submitLabel="Save settings" submitClassName="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Current academic session *" htmlFor="session" hint="Format: 2026/2027">
              <input inputMode="text" id="session" name="current_session" defaultValue={settings.current_session} required className="admin-input" placeholder="2026/2027" />
            </Field>
            <Field label="Current term *" htmlFor="term">
              <select id="term" name="current_term" defaultValue={settings.current_term} className="admin-input">
                {TERMS.map((term) => <option key={term} value={term}>{term}</option>)}
              </select>
            </Field>
            <Field label="Result fee gate (%)" htmlFor="gate" hint="0 = families always see published results. e.g. 60 = at least 60% of billed fees must be paid. Fees can also be gated per category.">
              <input inputMode="decimal" id="gate" name="result_gate_percent" type="number" min={0} max={100} defaultValue={settings.result_gate_percent} className="admin-input" />
            </Field>
          </div>
        </ActionForm>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Classes" description={`${classes.length} configured. Students and forms use these class names.`}>
          <details className="mb-4 rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-heading text-sm font-bold text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-3.5 w-3.5" /></span> Add a class
            </summary>
            <div className="border-t border-slate-200 p-3 sm:p-4">
              <ActionForm action={createClassAction} submitLabel="Add class" resetOnSuccess compact>
                <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
                  <Field label="Class name *" htmlFor="new-class-name">
                    <input inputMode="text" id="new-class-name" name="name" required maxLength={80} className="admin-input" placeholder="e.g. JSS 1" />
                  </Field>
                  <Field label="Sort order" htmlFor="new-class-sort">
                    <input inputMode="numeric" id="new-class-sort" name="sort_order" type="number" defaultValue={classes.length + 1} className="admin-input" />
                  </Field>
                  <label className="flex items-center gap-2 pb-2 text-xs font-medium text-slate-700">
                    <input type="checkbox" name="active" defaultChecked className="h-4 w-4 accent-brand-blue" /> Active
                  </label>
                </div>
              </ActionForm>
            </div>
          </details>

          {classes.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No classes yet. Add the first class above.</p>
          ) : (
            <div className="space-y-2">
              {classes.map((item) => (
                <details key={item.id} className="rounded-xl border border-slate-200">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <GraduationCap className="h-4 w-4 text-brand-blue" /> {item.name}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {item.active ? 'Active' : 'Inactive'} · order {item.sort_order}
                    </span>
                  </summary>
                  <div className="border-t border-slate-100 p-3 sm:p-4">
                    <ActionForm action={updateClassAction} submitLabel="Save class" compact>
                      <input type="hidden" name="id" value={item.id} />
                      <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
                        <Field label="Class name" htmlFor={`class-name-${item.id}`}>
                          <input inputMode="text" id={`class-name-${item.id}`} name="name" defaultValue={item.name} required maxLength={80} className="admin-input" />
                        </Field>
                        <Field label="Sort order" htmlFor={`class-sort-${item.id}`}>
                          <input inputMode="numeric" id={`class-sort-${item.id}`} name="sort_order" type="number" defaultValue={item.sort_order} className="admin-input" />
                        </Field>
                        <label className="flex items-center gap-2 pb-2 text-xs font-medium text-slate-700">
                          <input type="checkbox" name="active" defaultChecked={item.active} className="h-4 w-4 accent-brand-blue" /> Active
                        </label>
                      </div>
                    </ActionForm>
                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <ActionForm action={deleteClassAction} submitLabel="Delete class" compact confirmText={`Delete class "${item.name}"? Existing student and result records keep this class label.`} submitClassName={deleteButton}>
                        <input type="hidden" name="id" value={item.id} />
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionForm>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Subjects" description={`${subjects.length} configured. Subjects appear as suggestions on results and assessments.`}>
          <details className="mb-4 rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-heading text-sm font-bold text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-3.5 w-3.5" /></span> Add a subject
            </summary>
            <div className="border-t border-slate-200 p-3 sm:p-4">
              <ActionForm action={createSubjectAction} submitLabel="Add subject" resetOnSuccess compact>
                <div className="grid gap-3 sm:grid-cols-[1fr_110px_100px_auto] sm:items-end">
                  <Field label="Subject name *" htmlFor="new-subject-name">
                    <input inputMode="text" id="new-subject-name" name="name" required maxLength={80} className="admin-input" placeholder="e.g. Mathematics" />
                  </Field>
                  <Field label="Code" htmlFor="new-subject-code">
                    <input inputMode="text" id="new-subject-code" name="code" maxLength={20} className="admin-input" placeholder="MTH" />
                  </Field>
                  <Field label="Sort order" htmlFor="new-subject-sort">
                    <input inputMode="numeric" id="new-subject-sort" name="sort_order" type="number" defaultValue={subjects.length + 1} className="admin-input" />
                  </Field>
                  <label className="flex items-center gap-2 pb-2 text-xs font-medium text-slate-700">
                    <input type="checkbox" name="active" defaultChecked className="h-4 w-4 accent-brand-blue" /> Active
                  </label>
                </div>
              </ActionForm>
            </div>
          </details>

          {subjects.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No subjects yet. Add the first subject above.</p>
          ) : (
            <div className="space-y-2">
              {subjects.map((item) => (
                <details key={item.id} className="rounded-xl border border-slate-200">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <CalendarCog className="h-4 w-4 text-brand-blue" /> {item.name}
                      {item.code ? <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">{item.code}</span> : null}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {item.active ? 'Active' : 'Inactive'}
                    </span>
                  </summary>
                  <div className="border-t border-slate-100 p-3 sm:p-4">
                    <ActionForm action={updateSubjectAction} submitLabel="Save subject" compact>
                      <input type="hidden" name="id" value={item.id} />
                      <div className="grid gap-3 sm:grid-cols-[1fr_110px_100px_auto] sm:items-end">
                        <Field label="Subject name" htmlFor={`subject-name-${item.id}`}>
                          <input inputMode="text" id={`subject-name-${item.id}`} name="name" defaultValue={item.name} required maxLength={80} className="admin-input" />
                        </Field>
                        <Field label="Code" htmlFor={`subject-code-${item.id}`}>
                          <input inputMode="text" id={`subject-code-${item.id}`} name="code" defaultValue={item.code ?? ''} maxLength={20} className="admin-input" />
                        </Field>
                        <Field label="Sort order" htmlFor={`subject-sort-${item.id}`}>
                          <input inputMode="numeric" id={`subject-sort-${item.id}`} name="sort_order" type="number" defaultValue={item.sort_order} className="admin-input" />
                        </Field>
                        <label className="flex items-center gap-2 pb-2 text-xs font-medium text-slate-700">
                          <input type="checkbox" name="active" defaultChecked={item.active} className="h-4 w-4 accent-brand-blue" /> Active
                        </label>
                      </div>
                    </ActionForm>
                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <ActionForm action={deleteSubjectAction} submitLabel="Delete subject" compact confirmText={`Delete subject "${item.name}"?`} submitClassName={deleteButton}>
                        <input type="hidden" name="id" value={item.id} />
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionForm>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-xl sm:rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-6 text-blue-800">
        <Save className="h-4 w-4 shrink-0" /> Classes and subjects are not pre-filled with invented school levels. Add only the classes and subjects that Creative Hands Academy actually runs.
      </div>
    </div>
  );
}
