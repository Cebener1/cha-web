import Link from 'next/link';
import { Inbox, Mail, Phone, Trash2 } from 'lucide-react';
import { PortalPageHeader, Panel, Field, Badge, EmptyState, StatCard } from '@/components/portal/ui';
import { ActionForm } from '@/components/admin/ActionForm';
import { requirePortal } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { formatPortalDateTime } from '@/lib/portal/utils';
import { deleteContactMessageAction, updateContactMessageAction } from '@/actions/portal/records';
import type { ContactMessage } from '@/lib/types';

export const dynamic = 'force-dynamic';
const STATUSES = ['new', 'read', 'replied', 'closed'] as const;
const STATUS_LABELS: Record<string, string> = { new: 'New', read: 'Read', replied: 'Replied', closed: 'Closed' };
const deleteButton = 'inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50';

function tone(status: string) {
  return status === 'new' ? 'gold' : status === 'replied' ? 'green' : status === 'read' ? 'blue' : 'slate';
}

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePortal('messages');
  const params = await searchParams;
  const filter = STATUSES.includes((params.status ?? '') as (typeof STATUSES)[number]) ? (params.status as string) : '';
  const supabase = await getPortalClient();
  const { data } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(500);
  const all = (data ?? []) as ContactMessage[];
  const filtered = filter ? all.filter((m) => m.status === filter) : all;
  const counts = Object.fromEntries(STATUSES.map((status) => [status, all.filter((m) => m.status === status).length]));

  return (
    <div>
      <PortalPageHeader title="Contact messages" description="Messages sent through the public website contact form. Update their status as the school office follows up." />

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <StatCard label="New messages" value={counts.new ?? 0} hint="Awaiting first review" tone="gold" icon={<Inbox className="h-4 w-4" />} />
        <StatCard label="Replied" value={counts.replied ?? 0} hint="Followed up" tone="green" icon={<Mail className="h-4 w-4" />} />
        <StatCard label="Total messages" value={all.length} hint="From the website" icon={<Mail className="h-4 w-4" />} />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/portal/messages" className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${!filter ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>All ({all.length})</Link>
        {STATUSES.map((status) => (
          <Link key={status} href={`/portal/messages?status=${status}`} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filter === status ? 'bg-brand-blue text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'}`}>
            {STATUS_LABELS[status]} ({counts[status] ?? 0})
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Panel><EmptyState icon={<Inbox className="h-5 w-5" />} title="No messages here" description={filter ? 'No messages have this status.' : 'Messages from the website contact form will appear here.'} /></Panel>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article key={item.id} className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-bold text-slate-900">{item.subject || 'Website enquiry'}</h2>
                    <Badge tone={tone(item.status) as 'gold' | 'green' | 'blue' | 'slate'}>{STATUS_LABELS[item.status] ?? item.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">From <span className="font-semibold text-slate-700">{item.name}</span> · {formatPortalDateTime(item.created_at)}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    <a href={`mailto:${item.email}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-blue hover:underline"><Mail className="h-3.5 w-3.5" /> {item.email}</a>
                    {item.phone ? <a href={`tel:${item.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-blue hover:underline"><Phone className="h-3.5 w-3.5" /> {item.phone}</a> : null}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-700">{item.message}</p>
                </div>
                <div className="w-full shrink-0 space-y-3 lg:w-[260px]">
                  <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
                    <ActionForm action={updateContactMessageAction} submitLabel="Update status" compact>
                      <input type="hidden" name="id" value={item.id} />
                      <Field label="Status" htmlFor={`msg-status-${item.id}`}>
                        <select id={`msg-status-${item.id}`} name="status" defaultValue={item.status} className="admin-input">
                          {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                        </select>
                      </Field>
                    </ActionForm>
                  </div>
                  <ActionForm action={deleteContactMessageAction} submitLabel="Delete message" confirmText="Delete this message? This cannot be undone." compact submitClassName={deleteButton}>
                    <input type="hidden" name="id" value={item.id} />
                    <Trash2 className="h-3.5 w-3.5" />
                  </ActionForm>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
