import Link from 'next/link';
import { BookOpen, ExternalLink, FileText, GraduationCap, Library, Paperclip, PlayCircle, Plus, Search, Trash2, UploadCloud } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, Notice, PageTabs, Collapsible } from '@/components/portal/ui';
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
const RESOURCE_ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,image/jpeg,image/png,image/webp';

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
          <input inputMode="text" id={`lms-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={180} className="admin-input" placeholder="e.g. Week 3 Notes: Fractions" />
        </Field>
        <Field label="Material type *" htmlFor={`lms-type-${key}`}>
          <select id={`lms-type-${key}`} name="material_type" defaultValue={item?.material_type ?? 'note'} className="admin-input">
            {MATERIAL_TYPES.map((type) => <option key={type} value={type}>{MATERIAL_TYPE_LABELS[type]}</option>)}
          </select>
        </Field>
        <Field label="Subject" htmlFor={`lms-subject-${key}`}>
          <input inputMode="text" id={`lms-subject-${key}`} name="subject" list="subjects-list" defaultValue={item?.subject ?? ''} maxLength={80} className="admin-input" placeholder="e.g. Mathematics" />
        </Field>
        <Field label="Class" htmlFor={`lms-class-${key}`} hint="Leave blank to share with every class.">
          <input inputMode="text" id={`lms-class-${key}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} maxLength={80} className="admin-input" placeholder="All classes" />
        </Field>
        <Field label="Due or lesson date" htmlFor={`lms-due-${key}`}>
          <input id={`lms-due-${key}`} name="due_date" type="date" defaultValue={item?.due_date ?? ''} className="admin-input" />
        </Field>
        <Field
          label="Upload resource file"
          htmlFor={`lms-file-${key}`}
          className="md:col-span-2"
          hint="PDF, Word, PowerPoint, Excel, text or image up to 10 MB. Replaces the current resource link when saved."
        >
          <input id={`lms-file-${key}`} name="resource_file" type="file" accept={RESOURCE_ACCEPT} className="admin-input file:mr-3 file:rounded-lg file:border-0 file:bg-brand-blueSoft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-blue" />
        </Field>
        <Field label="Resource link" htmlFor={`lms-link-${key}`} className="md:col-span-2 lg:col-span-2" hint="Optional. Must start with https://, http:// or /. Links open in a new tab.">
          <input inputMode="url" id={`lms-link-${key}`} name="link" type="url" defaultValue={item?.link ?? ''} maxLength={600} className="admin-input" placeholder="https://…" />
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

function typeTone(type: string) {
  if (type === 'video') return 'bg-rose-50 text-rose-600';
  if (type === 'practice_test' || type === 'cbt' || type === 'quiz') return 'bg-brand-goldSoft text-brand-blue';
  if (type === 'assignment') return 'bg-emerald-50 text-emerald-700';
  return 'bg-brand-blueSoft text-brand-blue';
}

export default async function LmsPage({ searchParams }: { searchParams: Promise<{ type?: string; class?: string; q?: string }> }) {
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
  const allMaterials = (materialsData ?? []) as LearningMaterial[];
  // Families never see unpublished drafts; the database enforces this too.
  const materials = family ? allMaterials.filter((m) => m.published) : allMaterials;
  const students = (studentsData ?? []) as PortalStudent[];
  const familyClasses = Array.from(new Set(students.map((s) => s.class_name))).sort();
  const classChoices = family
    ? familyClasses
    : Array.from(new Set(materials.map((m) => m.class_name).filter((name): name is string => Boolean(name)))).sort();

  const typeFilter = MATERIAL_TYPES.includes((params.type ?? '') as (typeof MATERIAL_TYPES)[number]) ? (params.type as string) : '';
  const classFilter = params.class && classChoices.includes(params.class) ? params.class : '';
  const q = (params.q ?? '').trim().slice(0, 80);
  const needle = q.toLowerCase();
  const visible = materials.filter((m) => {
    if (typeFilter && m.material_type !== typeFilter) return false;
    if (classFilter && m.class_name !== classFilter) return false;
    if (needle) {
      const haystack = `${m.title} ${m.subject ?? ''} ${m.description ?? ''} ${m.class_name ?? ''}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  const tabs = [
    { label: 'All', param: '', count: materials.length, active: !typeFilter },
    ...MATERIAL_TYPES.map((type) => ({
      label: MATERIAL_TYPE_LABELS[type] ?? type,
      param: type,
      count: materials.filter((m) => m.material_type === type).length,
      active: typeFilter === type,
    })),
  ];

  const filterQuery = (patch: Record<string, string>) => {
    const next = new URLSearchParams();
    if (patch.type ?? typeFilter) next.set('type', patch.type ?? typeFilter);
    if (patch.class ?? classFilter) next.set('class', patch.class ?? classFilter);
    if (patch.q ?? q) next.set('q', patch.q ?? q);
    const query = next.toString();
    return `/portal/lms${query ? `?${query}` : ''}`;
  };

  return (
    <div>
      <PortalPageHeader
        title="Learning materials"
        description={canEdit ? 'Share notes, videos, files, practice tests and links with classes. Unpublished materials stay hidden from families.' : 'Notes, videos, files and resources shared by your teachers for your class.'}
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
        <details className="group/add mb-5 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2.5 font-heading text-sm font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-blue text-white"><Plus className="h-4 w-4" /></span>
              Add learning material
              <Badge tone="slate">{MATERIAL_TYPES.length} types</Badge>
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-open/add:rotate-180 group-open/add:bg-brand-blueSoft group-open/add:text-brand-blue">
              <UploadCloud className="h-4 w-4" />
            </span>
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            <ActionForm action={saveLearningMaterialAction} submitLabel="Save material" resetOnSuccess>
              <MaterialFields classes={classes} subjects={subjects} />
            </ActionForm>
          </div>
        </details>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <PageTabs tabs={tabs} param="type" basePath="/portal/lms" className="mb-0" />
        <form method="get" className="flex flex-wrap items-end gap-2">
          {typeFilter ? <input type="hidden" name="type" value={typeFilter} /> : null}
          <div className="min-w-[160px] flex-1">
            <label htmlFor="lms-search" className="admin-label">Search materials</label>
            <input inputMode="text" id="lms-search" name="q" defaultValue={q} className="admin-input" placeholder="Title, subject or description" />
          </div>
          {classChoices.length > 0 ? (
            <div className="w-[150px]">
              <label htmlFor="lms-class-filter" className="admin-label">Class</label>
              <select id="lms-class-filter" name="class" defaultValue={classFilter} className="admin-input">
                <option value="">All classes</option>
                {classChoices.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
          ) : null}
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blue px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-blueDark">
            <Search className="h-3.5 w-3.5" /> Filter
          </button>
          {typeFilter || classFilter || q ? (
            <Link href="/portal/lms" className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-brand-blue hover:text-brand-blue">
              Clear
            </Link>
          ) : null}
        </form>
      </div>

      {visible.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title={materials.length === 0 ? 'No learning materials yet' : 'No materials match these filters'}
            description={
              materials.length === 0
                ? canEdit
                  ? 'Add notes, videos, files or practice resources using the form above. They will appear for the selected class once published.'
                  : 'Your teachers have not shared materials for your class yet. Check back soon.'
                : 'Try a different material type, class or search term.'
            }
          >
            {typeFilter || classFilter || q ? (
              <Link href="/portal/lms" className="rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blueDark">Show all materials</Link>
            ) : null}
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-blue/30 hover:shadow-soft sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${typeTone(item.material_type)}`}>
                  <TypeIcon type={item.material_type} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-bold text-slate-900">{item.title}</h2>
                    <Badge tone="blue">{MATERIAL_TYPE_LABELS[item.material_type] ?? item.material_type}</Badge>
                    {!item.published ? <Badge tone="orange">Draft · hidden from families</Badge> : null}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                    <span>{item.subject || 'General'}</span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1"><GraduationCap className="h-3 w-3" /> {item.class_name || 'All classes'}</span>
                    {item.due_date ? <><span className="text-slate-300">•</span><span>{formatPortalDate(item.due_date)}</span></> : null}
                  </p>
                </div>
              </div>
              {item.description ? <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-[13px] leading-6 text-slate-600">{item.description}</p> : null}
              {item.link ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-blueDark hover:shadow-soft"
                  >
                    {/\.(pdf|docx?|pptx?|xlsx?|txt|jpe?g|png|webp)$/i.test(item.link) ? <Paperclip className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                    Open resource
                  </a>
                </div>
              ) : null}

              {canEdit ? (
                <Collapsible title="Edit or delete this material" className="mt-4" tone="slate">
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
                </Collapsible>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
