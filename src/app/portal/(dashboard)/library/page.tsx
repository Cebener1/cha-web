import Link from 'next/link';
import { BookMarked, CheckCircle2, Library, Plus, Search, Trash2, Undo2, XCircle } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard, Notice } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { canManage, isFamilyRole } from '@/lib/portal/access';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { getAcademicOptions } from '@/lib/portal/data';
import { LOAN_STATUS_LABELS, RESOURCE_TYPE_LABELS, formatPortalDate, fullName } from '@/lib/portal/utils';
import { deleteLibraryItemAction, processLoanAction, requestLoanAction, saveLibraryItemAction } from '@/actions/portal/library';
import type { LibraryItem, LibraryLoan, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';
const ITEM_TYPES = ['book', 'ebook', 'journal', 'past_questions', 'video'] as const;
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';
const smallButton = 'inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition';

function loanTone(status: string) {
  return status === 'borrowed' ? 'blue' : status === 'requested' ? 'gold' : status === 'returned' ? 'green' : 'red';
}

function ItemFields({ item, classes, subjects }: { item?: LibraryItem; classes: { name: string }[]; subjects: { name: string }[] }) {
  const key = item?.id ?? 'new';
  return (
    <>
      <datalist id="classes-list">{classes.map((c) => <option key={c.name} value={c.name} />)}</datalist>
      <datalist id="subjects-list">{subjects.map((s) => <option key={s.name} value={s.name} />)}</datalist>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Title *" htmlFor={`lib-title-${key}`} className="lg:col-span-2">
          <input inputMode="text" id={`lib-title-${key}`} name="title" defaultValue={item?.title ?? ''} required maxLength={200} className="admin-input" placeholder="e.g. New General Mathematics" />
        </Field>
        <Field label="Author" htmlFor={`lib-author-${key}`}>
          <input inputMode="text" id={`lib-author-${key}`} name="author" defaultValue={item?.author ?? ''} maxLength={160} className="admin-input" placeholder="Author or publisher" />
        </Field>
        <Field label="Item type *" htmlFor={`lib-type-${key}`}>
          <select id={`lib-type-${key}`} name="item_type" defaultValue={item?.item_type ?? 'book'} className="admin-input">
            {ITEM_TYPES.map((type) => <option key={type} value={type}>{RESOURCE_TYPE_LABELS[type]}</option>)}
          </select>
        </Field>
        <Field label="Subject" htmlFor={`lib-subject-${key}`}>
          <input inputMode="text" id={`lib-subject-${key}`} name="subject" list="subjects-list" defaultValue={item?.subject ?? ''} maxLength={80} className="admin-input" placeholder="e.g. Mathematics" />
        </Field>
        <Field label="Class (optional)" htmlFor={`lib-class-${key}`} hint="Leave blank for every class.">
          <input inputMode="text" id={`lib-class-${key}`} name="class_name" list="classes-list" defaultValue={item?.class_name ?? ''} maxLength={80} className="admin-input" placeholder="All classes" />
        </Field>
        <Field label="Total copies *" htmlFor={`lib-copies-${key}`}>
          <input inputMode="numeric" id={`lib-copies-${key}`} name="copies" type="number" min={0} max={100000} defaultValue={item?.copies ?? 1} required className="admin-input" />
        </Field>
        <Field label="Available now *" htmlFor={`lib-available-${key}`} hint="Cannot be more than total copies.">
          <input inputMode="numeric" id={`lib-available-${key}`} name="available" type="number" min={0} max={100000} defaultValue={item?.available ?? 1} required className="admin-input" />
        </Field>
        <Field label="Link (optional)" htmlFor={`lib-link-${key}`} className="md:col-span-2" hint="For e-books, videos or online resources. Must start with https://, http:// or /.">
          <input inputMode="url" id={`lib-link-${key}`} name="link" type="url" defaultValue={item?.link ?? ''} maxLength={600} className="admin-input" placeholder="https://…" />
        </Field>
        <Field label="Description" htmlFor={`lib-desc-${key}`} className="md:col-span-2">
          <textarea id={`lib-desc-${key}`} name="description" defaultValue={item?.description ?? ''} rows={2} maxLength={2000} className="admin-input" placeholder="Short summary of the item…" />
        </Field>
      </div>
    </>
  );
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requirePortal('library');
  const role = session.profile.role;
  const family = isFamilyRole(role);
  const canEdit = canManage(role, 'library');
  const params = await searchParams;
  const q = (params.q ?? '').trim().slice(0, 80);
  const supabase = await getPortalClient();
  const { classes, subjects } = await getAcademicOptions(supabase);

  const [itemsRes, loansRes, studentsRes] = await Promise.all([
    supabase.from('library_items').select('*').order('title', { ascending: true }).limit(800),
    supabase.from('library_loans').select('*').order('requested_at', { ascending: false }).limit(1000),
    supabase.from('students').select('*').order('first_name', { ascending: true }),
  ]);
  const allItems = (itemsRes.data ?? []) as LibraryItem[];
  const loans = (loansRes.data ?? []) as LibraryLoan[];
  const students = (studentsRes.data ?? []) as PortalStudent[];
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const itemMap = new Map(allItems.map((i) => [i.id, i]));

  const search = q.toLowerCase();
  const items = search
    ? allItems.filter((i) => `${i.title} ${i.author ?? ''} ${i.subject ?? ''} ${i.description ?? ''}`.toLowerCase().includes(search))
    : allItems;

  // ------------------------------------------------------------------
  // Family view
  // ------------------------------------------------------------------
  if (family) {
    const activeLoans = loans.filter((l) => l.status === 'requested' || l.status === 'borrowed');
    const today = new Date().toISOString().slice(0, 10);
    const overdue = loans.filter((l) => l.status === 'borrowed' && l.due_date && l.due_date < today);

    return (
      <div>
        <PortalPageHeader
          title="Library"
          description="Browse the school library catalogue and request books for your children. The librarian confirms pickup and records returns."
        />

        {students.length === 0 ? (
          <div className="mb-5"><Notice tone="amber">No student is linked to your account yet. Please contact the school office so your child's record is linked before requesting library items.</Notice></div>
        ) : null}

        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
          <StatCard label="Catalogue items" value={allItems.length} hint={`${allItems.reduce((sum, i) => sum + Number(i.available), 0)} copies available now`} icon={<Library className="h-4 w-4" />} />
          <StatCard label="Active requests & loans" value={activeLoans.length} hint="Requested or currently borrowed" tone="gold" icon={<BookMarked className="h-4 w-4" />} />
          <StatCard label="Overdue" value={overdue.length} hint="Borrowed items past their due date" tone={overdue.length > 0 ? 'orange' : 'green'} icon={<CheckCircle2 className="h-4 w-4" />} />
        </div>

        <Panel title="My requests & loans" className="mb-6" description="Only your children's library activity is shown.">
          {loans.length === 0 ? (
            <p className="text-sm text-slate-500">You have not requested any library items yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl sm:rounded-2xl border border-slate-200">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Requested</th>
                    <th className="px-4 py-3">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loans.map((loan) => {
                    const item = itemMap.get(loan.item_id);
                    const student = studentMap.get(loan.student_id);
                    return (
                      <tr key={loan.id}>
                        <td className="px-4 py-3 font-semibold text-slate-800">{item?.title ?? 'Item removed'}</td>
                        <td className="px-4 py-3 text-slate-600">{student ? fullName(student) : 'Student'}</td>
                        <td className="px-4 py-3"><Badge tone={loanTone(loan.status) as 'blue' | 'gold' | 'green' | 'red'}>{LOAN_STATUS_LABELS[loan.status] ?? loan.status}</Badge></td>
                        <td className="px-4 py-3 text-slate-500">{formatPortalDate(loan.requested_at)}</td>
                        <td className="px-4 py-3 text-slate-500">{loan.due_date ? formatPortalDate(loan.due_date) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel className="mb-6">
          <form method="get" className="flex gap-2">
            <input inputMode="text" name="q" defaultValue={q} className="admin-input" placeholder="Search by title, author or subject…" aria-label="Search library catalogue" />
            <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blueDark"><Search className="h-4 w-4" /> Search</button>
            {q ? <Link href="/portal/library" className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">Clear</Link> : null}
          </form>
        </Panel>

        {items.length === 0 ? (
          <Panel><EmptyState icon={<Library className="h-5 w-5" />} title={q ? 'No items match your search' : 'The library catalogue is empty'} description={q ? 'Try a different title, author or subject.' : 'The librarian has not added any items yet. Please check back later.'} /></Panel>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const eligible = students.filter((s) => !item.class_name || s.class_name === item.class_name);
              const activeForStudent = loans.filter((l) => l.item_id === item.id && (l.status === 'requested' || l.status === 'borrowed'));
              return (
                <article key={item.id} className="flex flex-col rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-heading text-sm font-bold text-slate-900">{item.title}</h2>
                      <p className="mt-0.5 text-[11px] text-slate-500">{item.author || 'Author not stated'}</p>
                    </div>
                    <Badge tone="blue">{RESOURCE_TYPE_LABELS[item.item_type] ?? item.item_type}</Badge>
                  </div>
                  <p className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                    {item.subject ? <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{item.subject}</span> : null}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{item.class_name || 'All classes'}</span>
                  </p>
                  {item.description ? <p className="mt-2 flex-1 text-xs leading-6 text-slate-600">{item.description}</p> : <div className="flex-1" />}
                  <p className="mt-3 text-[11px] font-semibold text-slate-600">
                    {item.available > 0 ? <span className="text-emerald-700">{item.available} of {item.copies} copies available</span> : <span className="text-red-600">No copies available right now</span>}
                  </p>
                  {item.link && (item.link.startsWith('https://') || item.link.startsWith('http://') || item.link.startsWith('/')) ? (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="mt-2 text-[11px] font-semibold text-brand-blue hover:underline">Open online resource</a>
                  ) : null}

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    {eligible.length === 0 ? (
                      <p className="text-[11px] text-slate-500">This item is assigned to {item.class_name}, which is not your child&apos;s class.</p>
                    ) : item.available <= 0 ? (
                      <p className="text-[11px] text-amber-700">Please check back later or ask the librarian.</p>
                    ) : (
                      <ActionForm action={requestLoanAction} submitLabel="Request this item" compact>
                        <input type="hidden" name="item_id" value={item.id} />
                        <Field label="Request for" htmlFor={`loan-student-${item.id}`}>
                          <select id={`loan-student-${item.id}`} name="student_id" defaultValue={eligible[0]?.id ?? ''} required className="admin-input">
                            {eligible.map((s) => {
                              const hasActive = activeForStudent.some((l) => l.student_id === s.id);
                              return <option key={s.id} value={s.id} disabled={hasActive}>{fullName(s)} · {s.class_name}{hasActive ? ' (already requested/borrowed)' : ''}</option>;
                            })}
                          </select>
                        </Field>
                      </ActionForm>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Staff view: librarian and school administrators
  // ------------------------------------------------------------------
  if (!canEdit) {
    return (
      <Panel>
        <EmptyState icon={<Library className="h-5 w-5" />} title="Library catalogue" description="The library is managed by the librarian and school administrators." />
      </Panel>
    );
  }

  const pending = loans.filter((l) => l.status === 'requested');
  const borrowed = loans.filter((l) => l.status === 'borrowed');
  const today = new Date().toISOString().slice(0, 10);
  const overdue = borrowed.filter((l) => l.due_date && l.due_date < today);
  const totalCopies = allItems.reduce((sum, i) => sum + Number(i.copies), 0);
  const availableCopies = allItems.reduce((sum, i) => sum + Number(i.available), 0);

  return (
    <div>
      <PortalPageHeader
        title="Library"
        description="Manage the library catalogue, confirm loan requests, record returns and keep copy availability accurate. Families can browse the catalogue and request items for linked students."
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Catalogue items" value={allItems.length} hint={`${totalCopies} total copies`} icon={<Library className="h-4 w-4" />} />
        <StatCard label="Available copies" value={availableCopies} hint="Ready to lend" tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard label="Pending requests" value={pending.length} hint="Awaiting confirmation" tone="gold" icon={<BookMarked className="h-4 w-4" />} />
        <StatCard label="Borrowed / overdue" value={`${borrowed.length} / ${overdue.length}`} hint="Currently out; past due date" tone={overdue.length > 0 ? 'orange' : 'blue'} icon={<Undo2 className="h-4 w-4" />} />
      </div>

      <Panel title="Loan requests & borrowed items" description="Confirm a request when the student collects the item. Mark borrowed items as returned when they come back. Declined requests do not change availability." className="mb-6">
        {loans.length === 0 ? (
          <EmptyState icon={<BookMarked className="h-5 w-5" />} title="No loan activity yet" description="Requests from families and loans you record will appear here." />
        ) : (
          <div className="space-y-2">
            {loans.map((loan) => {
              const item = itemMap.get(loan.item_id);
              const student = studentMap.get(loan.student_id);
              return (
                <article key={loan.id} className="rounded-xl sm:rounded-2xl border border-slate-200 p-3 sm:p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-sm font-bold text-slate-900">{item?.title ?? 'Item removed'}</h3>
                        <Badge tone={loanTone(loan.status) as 'blue' | 'gold' | 'green' | 'red'}>{LOAN_STATUS_LABELS[loan.status] ?? loan.status}</Badge>
                        {loan.status === 'borrowed' && loan.due_date && loan.due_date < today ? <Badge tone="orange">Overdue</Badge> : null}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {student ? `${fullName(student)} · ${student.class_name} · ${student.admission_no}` : 'Student'}
                        {' · '}Requested {formatPortalDate(loan.requested_at)}
                        {loan.due_date ? ` · Due ${formatPortalDate(loan.due_date)}` : ''}
                        {loan.returned_at ? ` · Returned ${formatPortalDate(loan.returned_at)}` : ''}
                        {item ? ` · ${item.available}/${item.copies} copies available` : ''}
                      </p>
                    </div>
                    {loan.status === 'requested' || loan.status === 'borrowed' ? (
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {loan.status === 'requested' ? (
                          <>
                            <ActionForm action={processLoanAction} submitLabel="Mark borrowed" compact submitClassName="inline-flex items-center gap-1.5 rounded-lg bg-brand-blue px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-blueDark">
                              <input type="hidden" name="id" value={loan.id} />
                              <input type="hidden" name="action" value="borrow" />
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </ActionForm>
                            <ActionForm action={processLoanAction} submitLabel="Decline" compact confirmText="Decline this library request?" submitClassName="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50">
                              <input type="hidden" name="id" value={loan.id} />
                              <input type="hidden" name="action" value="decline" />
                              <XCircle className="h-3.5 w-3.5" />
                            </ActionForm>
                          </>
                        ) : (
                          <ActionForm action={processLoanAction} submitLabel="Mark returned" compact submitClassName="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700">
                            <input type="hidden" name="id" value={loan.id} />
                            <input type="hidden" name="action" value="return" />
                            <Undo2 className="h-3.5 w-3.5" />
                          </ActionForm>
                        )}
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Panel>

      <details className="mb-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm" open={allItems.length === 0}>
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-heading text-sm font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue text-white"><Plus className="h-4 w-4" /></span> Add a catalogue item
        </summary>
        <div className="border-t border-slate-100 p-3 sm:p-5">
          <ActionForm action={saveLibraryItemAction} submitLabel="Add to catalogue" resetOnSuccess>
            <ItemFields classes={classes} subjects={subjects} />
          </ActionForm>
        </div>
      </details>

      <Panel className="mb-6">
        <form method="get" className="flex gap-2">
          <input inputMode="text" name="q" defaultValue={q} className="admin-input" placeholder="Search the catalogue by title, author or subject…" aria-label="Search library catalogue" />
          <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blueDark"><Search className="h-4 w-4" /> Search</button>
          {q ? <Link href="/portal/library" className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-brand-blue hover:text-brand-blue">Clear</Link> : null}
        </form>
      </Panel>

      <h2 className="mb-3 font-heading text-lg font-bold text-slate-900">Catalogue <span className="text-sm font-normal text-slate-500">({items.length}{q ? ` of ${allItems.length}` : ''})</span></h2>
      {items.length === 0 ? (
        <Panel><EmptyState icon={<Library className="h-5 w-5" />} title={q ? 'No items match your search' : 'No catalogue items yet'} description={q ? 'Try a different search term.' : 'Add the first book or resource using the form above.'} /></Panel>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-heading text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.author || 'Author not stated'}</p>
                </div>
                <Badge tone="blue">{RESOURCE_TYPE_LABELS[item.item_type] ?? item.item_type}</Badge>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">{item.subject || 'General'}{item.class_name ? ` · ${item.class_name}` : ' · All classes'}</p>
              {item.description ? <p className="mt-2 text-xs leading-6 text-slate-600">{item.description}</p> : null}
              <p className="mt-3 text-[11px] font-semibold text-slate-600">{item.available} of {item.copies} copies available</p>
              {item.link ? <p className="mt-1 truncate text-[11px] text-brand-blue">{item.link}</p> : null}

              <details className="mt-4 border-t border-slate-100 pt-3">
                <summary className="cursor-pointer text-xs font-semibold text-brand-blue">Edit or delete this item</summary>
                <div className="mt-4">
                  <ActionForm action={saveLibraryItemAction} submitLabel="Save changes">
                    <input type="hidden" name="id" value={item.id} />
                    <ItemFields item={item} classes={classes} subjects={subjects} />
                  </ActionForm>
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <ActionForm action={deleteLibraryItemAction} submitLabel="Delete item" confirmText={`Delete "${item.title}" from the catalogue? Its loan history will also be removed.`} submitClassName={deleteButton}>
                      <input type="hidden" name="id" value={item.id} />
                      <Trash2 className="h-3.5 w-3.5" />
                    </ActionForm>
                  </div>
                </div>
              </details>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
