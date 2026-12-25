import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  MessageSquare,
  Phone,
  Trash2,
  UserRound,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { requireManager } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { deleteEnquiryAction, updateEnquiryStatusAction } from '@/actions/inbox';
import { formatDateTime, telHref } from '@/lib/utils';
import type { AdmissionEnquiry } from '@/lib/types';

export const dynamic = 'force-dynamic';

const STATUSES: { value: string; label: string; badge: string }[] = [
  { value: 'new', label: 'New', badge: 'bg-brand-goldSoft text-brand-blue' },
  { value: 'contacted', label: 'Contacted', badge: 'bg-blue-50 text-blue-700' },
  { value: 'under_review', label: 'Under Review', badge: 'bg-indigo-50 text-indigo-700' },
  { value: 'assessment', label: 'Assessment', badge: 'bg-purple-50 text-purple-700' },
  { value: 'offered', label: 'Offered', badge: 'bg-emerald-50 text-emerald-700' },
  { value: 'accepted', label: 'Accepted', badge: 'bg-emerald-100 text-emerald-800' },
  { value: 'declined', label: 'Declined', badge: 'bg-red-50 text-red-700' },
  { value: 'closed', label: 'Closed', badge: 'bg-slate-100 text-slate-500' },
];

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireManager();
  const { status: statusParam } = await searchParams;
  const filter = STATUSES.some((item) => item.value === statusParam) ? (statusParam as string) : '';

  const supabase = await createClient();
  const { data } = await supabase.from('admission_enquiries').select('*').order('created_at', { ascending: false });
  const all = (data ?? []) as AdmissionEnquiry[];
  const enquiries = filter ? all.filter((item) => item.status === filter) : all;
  const counts: Record<string, number> = {
    all: all.length,
    ...Object.fromEntries(STATUSES.map((item) => [item.value, all.filter((e) => e.status === item.value).length])),
  };

  return (
    <div>
      <AdminPageHeader
        title="Admission Enquiries"
        description="Enquiries submitted through the public admission form. Contact the parent directly using the details below."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { key: '', label: 'All' },
          ...STATUSES.map((item) => ({ key: item.value, label: item.label })),
        ].map((tab) => (
          <Link
            key={tab.key || 'all'}
            href={tab.key ? `/admin/enquiries?status=${tab.key}` : '/admin/enquiries'}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === tab.key
                ? 'bg-brand-blue text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'
            }`}
          >
            {tab.label} <span className="opacity-70">({counts[tab.key] ?? counts.all})</span>
          </Link>
        ))}
      </div>

      {enquiries.length === 0 ? (
        <div className="admin-card text-center">
          <Inbox className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 font-heading text-lg font-bold text-slate-900">
            {all.length === 0 ? 'No admission enquiries yet' : 'No enquiries in this view'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
            {all.length === 0
              ? 'When a parent or guardian completes the admission enquiry form on the website, it will appear here.'
              : 'Try selecting a different status filter.'}
          </p>
          {all.length > 0 ? (
            <Link href="/admin/enquiries" className="btn-outline btn-sm mt-5">
              View all enquiries
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((enquiry) => {
            const statusMeta = STATUSES.find((s) => s.value === enquiry.status) ?? STATUSES[0];
            return (
              <article key={enquiry.id} className="admin-card">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.badge}`}>
                        {statusMeta.label}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {formatDateTime(enquiry.created_at)}
                      </span>
                    </div>

                    <div className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>
                          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Parent / Guardian
                          </span>
                          <span className="font-semibold text-slate-900">{enquiry.parent_name}</span>
                        </span>
                      </p>
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>
                          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Student
                          </span>
                          <span className="font-semibold text-slate-900">{enquiry.student_name}</span>
                          {enquiry.intended_class ? (
                            <span className="text-slate-500"> • {enquiry.intended_class}</span>
                          ) : null}
                        </span>
                      </p>
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>
                          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Phone
                          </span>
                          <a href={telHref(enquiry.phone)} className="font-semibold text-brand-blue hover:underline">
                            {enquiry.phone}
                          </a>
                        </span>
                      </p>
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>
                          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Email
                          </span>
                          {enquiry.email ? (
                            <a href={`mailto:${enquiry.email}`} className="font-semibold text-brand-blue hover:underline">
                              {enquiry.email}
                            </a>
                          ) : (
                            <span className="text-slate-400">Not provided</span>
                          )}
                        </span>
                      </p>
                    </div>

                    {enquiry.message ? (
                      <div className="mt-4 rounded-xl bg-slate-50 p-4">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                          <MessageSquare className="h-3.5 w-3.5" /> Message
                        </p>
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-slate-700">{enquiry.message}</p>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:w-64">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Update status</p>
                    <ActionForm action={updateEnquiryStatusAction} compact>
                      <input type="hidden" name="id" value={enquiry.id} />
                      <select name="status" defaultValue={enquiry.status} aria-label="Enquiry status" className="admin-input">
                        {STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-blueDark"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Save status
                      </button>
                    </ActionForm>
                    <ActionForm
                      action={deleteEnquiryAction}
                      submitLabel="Delete enquiry"
                      compact
                      confirmText={`Delete the enquiry from ${enquiry.parent_name}? This cannot be undone.`}
                      submitClassName="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <input type="hidden" name="id" value={enquiry.id} />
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
