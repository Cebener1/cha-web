import { BellRing, Megaphone, Plus, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { formatPortalDateTime, AUDIENCE_LABELS } from '@/lib/portal/utils';
import { toDateTimeLocal } from '@/lib/utils';
import { deleteAnnouncementAction, saveAnnouncementAction } from '@/actions/portal/records';
import type { PortalAnnouncement } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

export default async function AnnouncementsPage() {
  const session = await requirePortal('announcements');
  const canEdit = canManage(session.profile.role, 'announcements');
  const supabase = await getPortalClient();
  const [{ data }, { classes }] = await Promise.all([
    supabase.from('portal_announcements').select('*').order('published_at', { ascending: false }),
    getAcademicOptions(supabase),
  ]);
  const items = (data ?? []) as PortalAnnouncement[];
  const now = new Date().toISOString();

  function AnnouncementFields({ item }: { item?: PortalAnnouncement }) {
    return (
      <>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Title *" htmlFor={`ann-title-${item?.id ?? 'new'}`} className="md:col-span-2">
            <input inputMode="text" id={`ann-title-${item?.id ?? 'new'}`} name="title" defaultValue={item?.title ?? ''} required maxLength={180} className="admin-input" placeholder="e.g. Mid-term break dates" />
          </Field>
          <Field label="Audience *" htmlFor={`ann-audience-${item?.id ?? 'new'}`}>
            <select id={`ann-audience-${item?.id ?? 'new'}`} name="audience" defaultValue={item?.audience ?? 'everyone'} className="admin-input">
              {Object.entries(AUDIENCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="Class (optional)" htmlFor={`ann-class-${item?.id ?? 'new'}`} hint="Leave blank for all classes, or choose a class from Academic settings.">
            <input inputMode="text" id={`ann-class-${item?.id ?? 'new'}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} className="admin-input" placeholder="All classes" />
          </Field>
          <Field label="Category" htmlFor={`ann-category-${item?.id ?? 'new'}`}>
            <input inputMode="text" id={`ann-category-${item?.id ?? 'new'}`} name="category" defaultValue={item?.category ?? ''} maxLength={40} className="admin-input" placeholder="e.g. Event, Reminder, Holiday" />
          </Field>
          <Field label="Publish date & time (optional)" htmlFor={`ann-published-${item?.id ?? 'new'}`} hint="Leave blank to publish now.">
            <input id={`ann-published-${item?.id ?? 'new'}`} name="published_at" type="datetime-local" defaultValue={toDateTimeLocal(item?.published_at)} className="admin-input" />
          </Field>
          <Field label="Message *" htmlFor={`ann-body-${item?.id ?? 'new'}`} className="md:col-span-2">
            <textarea id={`ann-body-${item?.id ?? 'new'}`} name="body" defaultValue={item?.body ?? ''} required rows={5} maxLength={8000} className="admin-input" placeholder="Write the announcement for families or staff…" />
          </Field>
          <Field label="Author name" htmlFor={`ann-author-${item?.id ?? 'new'}`}>
            <input inputMode="text" id={`ann-author-${item?.id ?? 'new'}`} name="author_name" defaultValue={item?.author_name ?? session.profile.full_name ?? ''} maxLength={120} className="admin-input" />
          </Field>
        </div>
        <datalist id="classes-list">{classes.map((c) => <option key={c.id} value={c.name} />)}</datalist>
      </>
    );
  }

  return (
    <div>
      <PortalPageHeader
        title="Announcements"
        description={canEdit ? 'Publish notices to families and staff. Families only see announcements addressed to them.' : 'School notices addressed to you and your children.'}
      />

      {canEdit ? (
        <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={items.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Write a new announcement
          </summary>
          <div className="border-t border-slate-100 p-3 sm:p-5">
            <ActionForm action={saveAnnouncementAction} submitLabel="Publish announcement" resetOnSuccess>
              <AnnouncementFields />
            </ActionForm>
          </div>
        </details>
      ) : null}

      {items.length === 0 ? (
        <Panel><EmptyState icon={<Megaphone className="h-5 w-5" />} title="No announcements yet" description={canEdit ? 'Write your first announcement above. It will appear here and on the dashboard.' : 'School announcements for you will appear here.'} /></Panel>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const scheduled = new Date(item.published_at).getTime() > Date.now();
            return (
              <article key={item.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900">{item.title}</h2>
                      <Badge tone={item.audience === 'everyone' ? 'blue' : item.audience === 'parents' ? 'gold' : item.audience === 'students' ? 'green' : 'purple'}>
                        {AUDIENCE_LABELS[item.audience] ?? item.audience}
                      </Badge>
                      {item.class_name ? <Badge tone="slate">{item.class_name}</Badge> : null}
                      {scheduled ? <Badge tone="orange">Scheduled</Badge> : null}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {item.author_name || 'School office'} · {formatPortalDateTime(item.published_at)}
                      {item.category ? ` · ${item.category}` : ''}
                    </p>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{item.body}</p>

                {canEdit ? (
                  <details className="mt-4 border-t border-slate-100 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this announcement</summary>
                    <div className="mt-4">
                      <ActionForm action={saveAnnouncementAction} submitLabel="Save changes">
                        <input type="hidden" name="id" value={item.id} />
                        <AnnouncementFields item={item} />
                      </ActionForm>
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <ActionForm action={deleteAnnouncementAction} submitLabel="Delete announcement" confirmText={`Delete "${item.title}"?`} submitClassName={deleteButton}>
                          <input type="hidden" name="id" value={item.id} />
                          <Trash2 className="h-3.5 w-3.5" />
                        </ActionForm>
                      </div>
                    </div>
                  </details>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
      <p className="mt-5 flex items-center gap-2 text-[11px] text-slate-400"><BellRing className="h-3.5 w-3.5" /> Past and current notices remain available here for reference.</p>
    </div>
  );
}
