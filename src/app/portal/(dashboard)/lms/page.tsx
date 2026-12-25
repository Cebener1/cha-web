import Link from 'next/link';
import { BookOpen, ExternalLink, FileText, Library, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { MATERIAL_TYPE_LABELS, formatPortalDate, fullName } from '@/lib/portal/utils';
import { deleteLearningMaterialAction, saveLearningMaterialAction } from '@/actions/portal/learning';
import type { LearningMaterial, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const MATERIAL_TYPES = ['note', 'video', 'assignment', 'quiz', 'practice_test', 'cbt'] as const;
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function TypeIcon({ type }: { type: string }) {
  if (type === 'video') return <PlayCircle className="h-4 w-4" />;
  if (type === 'note' || type === 'practice_test') return <FileText className="h-4 w-4" />;
  if (type === 'assignment' || type === 'quiz' || type === 'cbt') return <BookOpen className="h-4 w-4" />;
  return <Library className="h-4 w-4" />;
}

function MaterialFields({
  item,
  classes,
  subjects,
}: {
  item?: LearningMaterial;
  classes: { name: string }[];
  subjects: { name: string }[];
}) {
  const key = item?.id ?? 'new';
  return (
    <>
      <datalist id="classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <datalist id="subjects-list">{subjects.map((s) => <option key={s.name} value={s.name} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Field label="Title *" htmlFor={`lms-title-${key}`} className="lg:col-span-2">
          <input id={`lms-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={180} className="admin-input" placeholder="e.g. Week 3 Notes: Fractions" />
        </Field>
        <Field label="Material type *" htmlFor={`lms-type-${key}`}>
          <select id={`lms-type-${key}`} name="material_type" defaultValue={item?.material_type ?? 'note'} className="admin-input">
            {MATERIAL_TYPES.map((type) => <option key={type} value={type}>{MATERIAL_TYPE_LABELS[type]}</option>)}
          </select>
        </Field>
        <Field label="Subject" htmlFor={`lms-subject-${key}`}>
          <input id={`lms-subject-${key}`} name="subject" list="subjects-list" defaultValue={item?.subject ?? ''} maxLength={80} className="admin-input" placeholder="e.g. Mathematics" />
        </Field>
        <Field label="Class" htmlFor={`lms-class-${key}`} hint="Leave blank to share with every class.">
          <input id={`lms-class-${key}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} maxLength={80} className="admin-input" placeholder="All classes" />
        </Field>
        <Field label="Due or lesson date" htmlFor={`lms-due-${key}`}>
          <input id={`lms-due-${key}`} name="due_date" type="date" defaultValue={item?.due_date ?? ''} className="admin-input" />
        </Field>
        <Field label="Resource link" htmlFor={`lms-link-${key}`} className="md:col-span-2" hint="Optional. Must start with https://, http:// or /. Links open in a new tab.">
          <input id={`lms-link-${key}`} name="link" type="url" defaultValue={item?.link ?? ''} maxLength={600} className="admin-input" placeholder="https://…" />
        </Field>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" name="published" defaultChecked={item?.published ?? true} className="h-4 w-4 accent-brand-blue" /> Published to families
          </label>
        </div>
        <Field label="Description" htmlFor={`lms-desc-${key}`} className="md:col-span-2 lg:col-span-3">
          <textarea id={`lms-desc-${key}`} name="description" defaultValue={item?.description ?? ''} rows={3} maxLength={3000} className="admin-input" placeholder="What should students do with this material?" />
        </Field>
      </div>
    </>
  );
}

export default async function LmsPage({ searchParams }: { searchParams: Promise<{ type?: string; class?: string }> }) {
  const session = await requirePortal('lms');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'lms');
  const params = await searchParams;
  const supabase = await getPortalClient();
  const { classes, subjects } = await getAcademicOptions(supabase);

  const [{ data: materialsData }, { data: studentsData }] = await Promise.all([
    supabase.from('learning_materials').select('*').order('created_at', { ascending: false }).limit(400),
    family ? supabase.from('students').select('*').order('first_name', { ascending: true }) : Promise.resolve({ data: [] }),
  ]);
  const materials = (materialsData ?? []) as LearningMaterial[];
  const students = (studentsData ?? []) as PortalStudent[];
  const familyClasses = Array.from(new Set(students.map((s) => s.class_name))).sort();
  const classChoices = family ? familyClasses : Array.from(new Set(materials.map((m) => m.class_name).filter(Boolean))) as string[];

  const typeFilter = MATERIAL_TYPES.includes((params.type ?? '') as (typeof MATERIAL_TYPES)[number]) ? (params.type as string) : '';
  const classFilter = params.class && classChoices.includes(params.class) ? params.class : '';
  const visible = materials.filter(
    (m) =>
      (!typeFilter || m.material_type === typeFilter) &&
      (!classFilter || m.class_name === classFilter || (family && m.class_name === null)),
  );

  return (
    <div>
      <PortalPageHeader
        title="Learning materials"
        description={canEdit ? 'Share notes, videos, practice tests and links with classes. Unpublished materials stay hidden from families.' : 'Notes, videos and resources shared by your teachers for your class.'}
      />

      {family ? (
        students.length === 0 ? (
          <div className="mb-5"><Notice tone="amber">No student is linked to your account yet, so class materials cannot be shown. Please contact the school office.</Notice></div>
        ) : (
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Showing materials for:</span>
            {students.map((s) => <Badge key={s.id} tone="blue">{fullName(s)} · {s.class_name}</Badge>)}
          </div>
        )
      ) : null}

      {canEdit ? (
        <details className="mb-6 rounded-2xl border border-slate-200 bg-white shadow-sm" open={materials.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Add learning material
          </summary>
          <div className="border-t border-slate-100 p-5">
            <ActionForm action={saveLearningMaterialAction} submitLabel="Save material" resetOnSuccess>
              <MaterialFields classes={classes} subjects={subjects} />
            </ActionForm>
          </div>
        </details>
      ) : null}

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/portal/lms" className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${!typeFilter && !classFilter ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>All ({materials.length})</Link>
        {MATERIAL_TYPES.map((type) => (
          <Link key={type} href={`/portal/lms?type=${type}`} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${typeFilter === type ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>
            {MATERIAL_TYPE_LABELS[type]} ({materials.filter((m) => m.material_type === type).length})
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No learning materials here"
            description={canEdit ? 'Add notes, videos or practice resources using the form above. They will appear for the selected class once published.' : 'Your teachers have not shared materials for this filter yet.'}
          />
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => (
            <article key={item.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blueSoft text-brand-blue">
                  <TypeIcon type={item.material_type} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-bold text-slate-900">{item.title}</h2>
                    <Badge tone="blue">{MATERIAL_TYPE_LABELS[item.material_type] ?? item.material_type}</Badge>
                    {!item.published ? <Badge tone="orange">Draft</Badge> : null}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {item.subject || 'General'}{item.class_name ? ` · ${item.class_name}` : ' · All classes'}{item.due_date ? ` · ${formatPortalDate(item.due_date)}` : ''}{item.published ? '' : ' · Hidden from families'}
                  </p>
                </div>
              </div>
              {item.description ? <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{item.description}</p> : null}
              {item.link ? (
                <div className="mt-4">
                  <a href={item.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-blueDark">
                    <ExternalLink className="h-3.5 w-3.5" /> Open resource
                  </a>
                </div>
              ) : null}

              {canEdit ? (
                <details className="mt-4 border-t border-slate-100 pt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this material</summary>
                  <div className="mt-4">
                    <ActionForm action={saveLearningMaterialAction} submitLabel="Save changes">
                      <input type="hidden" name="id" value={item.id} />
                      <MaterialFields item={item} classes={classes} subjects={subjects} />
                    </ActionForm>
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <ActionForm action={deleteLearningMaterialAction} submitLabel="Delete material" confirmText={`Delete "${item.title}"? This cannot be undone.`} submitClassName={deleteButton}>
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
