import Link from 'next/link';
import { CalendarClock, ClipboardList, Mail, Phone, Trash2, UserCheck } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { formatPortalDateTime } from '@/lib/portal/utils';
import { ADMISSION_STATUSES, ADMISSION_STATUS_LABELS } from '@/lib/portal/utils';
import { deleteAdmissionAction, convertAdmissionAction, updateAdmissionAction } from '@/actions/portal/students';
import type { AdmissionEnquiry } from '@/lib/types';

export const dynamic = 'force-dynamic';
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function statusTone(status: string) {
  switch (status) {
    case 'new': return 'gold';
    case 'contacted': return 'blue';
    case 'under_review': return 'purple';
    case 'assessment': return 'orange';
    case 'offered': return 'green';
    case 'accepted': return 'green';
    case 'declined': return 'red';
    default: return 'slate';
  }
}

export default async function AdmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; converted?: string }>;
}) {
  await requirePortal('admissions');
  const params = await searchParams;
  const filter = ADMISSION_STATUSES.includes((params.status ?? '') as (typeof ADMISSION_STATUSES)[number]) ? (params.status as string) : '';
  const supabase = await getPortalClient();
  const { data } = await supabase.from('admission_enquiries').select('*').order('created_at', { ascending: false }).limit(500);
  const all = (data ?? []) as AdmissionEnquiry[];
  const { classes, settings } = await getAcademicOptions(supabase);
  const filtered = filter ? all.filter((item) => item.status === filter) : all;
  const counts = Object.fromEntries(ADMISSION_STATUSES.map((status) => [status, all.filter((item) => item.status === status).length]));
  const openCount = all.filter((item) => ['new', 'contacted', 'under_review', 'assessment'].includes(item.status)).length;
  const offeredCount = (counts.offered ?? 0) + (counts.accepted ?? 0);

  return (
    <div>
      <PortalPageHeader
        title="Admissions pipeline"
        description="Follow up website admission enquiries from first contact through assessment and offer, then admit the student directly into the school records."
        actions={<Link href="/admin/enquiries" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">Open website enquiries inbox</Link>}
      />

      {params.converted ? <div className="mb-5"><Notice tone="green">Admission converted successfully. The new student is now in the Students list and the application was marked accepted.</Notice></div> : null}

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Open applications" value={openCount} hint="New through assessment" icon={<ClipboardList className="h-4 w-4" />} />
        <StatCard label="Offers & acceptances" value={offeredCount} hint="Offered or accepted" tone="green" icon={<UserCheck className="h-4 w-4" />} />
        <StatCard label="Total enquiries" value={all.length} hint="From the public website form" tone="gold" icon={<CalendarClock className="h-4 w-4" />} />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/portal/admissions" className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${!filter ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>All ({all.length})</Link>
        {ADMISSION_STATUSES.map((status) => (
          <Link key={status} href={`/portal/admissions?status=${status}`} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filter === status ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>
            {ADMISSION_STATUS_LABELS[status]} ({counts[status] ?? 0})
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Panel><EmptyState icon={<ClipboardList className="h-5 w-5" />} title="No applications here" description={filter ? 'No applications are at this stage right now.' : 'New enquiries from the website admissions form will appear here automatically.'} /></Panel>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const nameParts = item.student_name.trim().split(/\s+/);
            const prefillFirst = nameParts[0] ?? '';
            const prefillSurname = nameParts.slice(1).join(' ');
            return (
              <article key={item.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-slate-900">{item.student_name}</h2>
                      <Badge tone={statusTone(item.status) as 'gold' | 'blue' | 'purple' | 'orange' | 'green' | 'red' | 'slate'}>{ADMISSION_STATUS_LABELS[item.status] ?? item.status}</Badge>
                      {item.intended_class ? <Badge tone="slate">Wants: {item.intended_class}</Badge> : null}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Parent / guardian: <span className="font-semibold text-slate-700">{item.parent_name}</span> · Received {formatPortalDateTime(item.created_at)}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      <a href={`tel:${item.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-blue hover:underline"><Phone className="h-3.5 w-3.5" /> {item.phone}</a>
                      {item.email ? <a href={`mailto:${item.email}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-blue hover:underline"><Mail className="h-3.5 w-3.5" /> {item.email}</a> : null}
                    </div>
                    {item.message ? <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600">{item.message}</p> : null}
                    {item.admin_notes ? <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-500"><strong className="text-slate-700">Admin notes:</strong> {item.admin_notes}</p> : null}
                  </div>

                  <div className="w-full shrink-0 lg:w-[330px]">
                    <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
                      <ActionForm action={updateAdmissionAction} submitLabel="Update application" compact>
                        <input type="hidden" name="id" value={item.id} />
                        <Field label="Pipeline stage" htmlFor={`adm-status-${item.id}`}>
                          <select id={`adm-status-${item.id}`} name="status" defaultValue={item.status} className="admin-input">
                            {ADMISSION_STATUSES.map((status) => <option key={status} value={status}>{ADMISSION_STATUS_LABELS[status]}</option>)}
                          </select>
                        </Field>
                        <div className="mt-3">
                          <Field label="Admin notes" htmlFor={`adm-notes-${item.id}`}>
                            <textarea id={`adm-notes-${item.id}`} name="admin_notes" defaultValue={item.admin_notes ?? ''} rows={3} maxLength={4000} className="admin-input" placeholder="Calls made, assessment date, documents received…" />
                          </Field>
                        </div>
                      </ActionForm>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-start gap-4 border-t border-slate-100 pt-4">
                  <details className="min-w-0 flex-1">
                    <summary className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-blueSoft px-4 py-2.5 text-xs font-semibold text-brand-blue transition hover:bg-brand-blue hover:text-white">
                      <UserCheck className="h-4 w-4" /> Admit as a student
                    </summary>
                    <div className="mt-4 rounded-xl sm:rounded-2xl border border-slate-200 p-3 sm:p-4">
                      <datalist id="classes-list">{classes.map((c) => <option key={c.id} value={c.name} />)}</datalist>
                      <ActionForm action={convertAdmissionAction} submitLabel="Create student record & mark accepted">
                        <input type="hidden" name="enquiry_id" value={item.id} />
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          <Field label="Admission number *" htmlFor={`conv-adm-${item.id}`}>
                            <input inputMode="text" id={`conv-adm-${item.id}`} name="admission_no" required maxLength={40} className="admin-input" placeholder="e.g. CHA/2026/001" />
                          </Field>
                          <Field label="First name *" htmlFor={`conv-first-${item.id}`}>
                            <input inputMode="text" id={`conv-first-${item.id}`} name="first_name" defaultValue={prefillFirst} required className="admin-input" />
                          </Field>
                          <Field label="Surname *" htmlFor={`conv-sur-${item.id}`}>
                            <input inputMode="text" id={`conv-sur-${item.id}`} name="surname" defaultValue={prefillSurname} required className="admin-input" />
                          </Field>
                          <Field label="Class admitted into *" htmlFor={`conv-class-${item.id}`}>
                            <input inputMode="text" id={`conv-class-${item.id}`} name="class_name" list="classes-list" defaultValue={item.intended_class ?? ''} required className="admin-input" />
                          </Field>
                          <Field label="Gender" htmlFor={`conv-gender-${item.id}`}>
                            <select id={`conv-gender-${item.id}`} name="gender" className="admin-input">
                              <option value="">Not recorded</option>
                              <option value="male">Male</option>
                              <option value="female">Female</option>
                            </select>
                          </Field>
                          <Field label="Date of birth" htmlFor={`conv-dob-${item.id}`}>
                            <input id={`conv-dob-${item.id}`} name="date_of_birth" type="date" className="admin-input" />
                          </Field>
                          <Field label="Session of admission" htmlFor={`conv-session-${item.id}`}>
                            <input inputMode="text" id={`conv-session-${item.id}`} name="session_of_admission" defaultValue={settings.current_session} className="admin-input" />
                          </Field>
                          <Field label="Guardian name" htmlFor={`conv-gname-${item.id}`}>
                            <input inputMode="text" id={`conv-gname-${item.id}`} name="guardian_name" defaultValue={item.parent_name} className="admin-input" />
                          </Field>
                          <Field label="Guardian phone" htmlFor={`conv-gphone-${item.id}`}>
                            <input inputMode="tel" id={`conv-gphone-${item.id}`} name="guardian_phone" defaultValue={item.phone} className="admin-input" />
                          </Field>
                          <Field label="Guardian email" htmlFor={`conv-gemail-${item.id}`}>
                            <input inputMode="email" id={`conv-gemail-${item.id}`} name="guardian_email" type="email" defaultValue={item.email ?? ''} className="admin-input" />
                          </Field>
                          <Field label="Home address" htmlFor={`conv-address-${item.id}`} className="sm:col-span-2">
                            <input inputMode="text" id={`conv-address-${item.id}`} name="address" className="admin-input" />
                          </Field>
                        </div>
                      </ActionForm>
                    </div>
                  </details>

                  <div className="pt-1">
                    <ActionForm action={deleteAdmissionAction} submitLabel="Delete enquiry" confirmText={`Delete the enquiry from ${item.parent_name}? This cannot be undone.`} compact submitClassName={deleteButton}>
                      <input type="hidden" name="id" value={item.id} />
                      <Trash2 className="h-3.5 w-3.5" />
                    </ActionForm>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
