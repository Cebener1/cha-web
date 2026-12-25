import Link from 'next/link';
import { CheckCircle2, Clock, Mail, MailOpen, MessageSquare, Phone, Trash2, UserRound } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { requireManager } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { deleteMessageAction, updateMessageStatusAction } from '@/actions/inbox';
import { formatDateTime, telHref } from '@/lib/utils';
import type { ContactMessage } from '@/lib/types';

export const dynamic = 'force-dynamic';

const STATUSES: { value: string; label: string; badge: string }[] = [
  { value: 'new', label: 'New', badge: 'bg-brand-goldSoft text-brand-blue' },
  { value: 'read', label: 'Read', badge: 'bg-blue-50 text-blue-700' },
  { value: 'replied', label: 'Replied', badge: 'bg-emerald-50 text-emerald-700' },
  { value: 'closed', label: 'Closed', badge: 'bg-slate-100 text-slate-500' },
];

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireManager();
  const { status: statusParam } = await searchParams;
  const filter = ['new', 'read', 'replied', 'closed'].includes(statusParam ?? '') ? (statusParam as string) : '';

  const supabase = await createClient();
  const { data } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
  const all = (data ?? []) as ContactMessage[];
  const messages = filter ? all.filter((item) => item.status === filter) : all;
  const counts: Record<string, number> = {
    all: all.length,
    new: all.filter((item) => item.status === 'new').length,
    read: all.filter((item) => item.status === 'read').length,
    replied: all.filter((item) => item.status === 'replied').length,
    closed: all.filter((item) => item.status === 'closed').length,
  };

  return (
    <div>
      <AdminPageHeader
        title="Contact Messages"
        description="Messages submitted through the website contact form. Reply by email or phone, then update the status."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { key: '', label: 'All' },
          { key: 'new', label: 'New' },
          { key: 'read', label: 'Read' },
          { key: 'replied', label: 'Replied' },
          { key: 'closed', label: 'Closed' },
        ].map((tab) => (
          <Link
            key={tab.key || 'all'}
            href={tab.key ? `/admin/messages?status=${tab.key}` : '/admin/messages'}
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

      {messages.length === 0 ? (
        <div className="admin-card text-center">
          <MailOpen className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 font-heading text-lg font-bold text-slate-900">
            {all.length === 0 ? 'No contact messages yet' : 'No messages in this view'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
            {all.length === 0
              ? 'Messages sent through the contact form on the website will appear here.'
              : 'Try selecting a different status filter.'}
          </p>
          {all.length > 0 ? (
            <Link href="/admin/messages" className="btn-outline btn-sm mt-5">
              View all messages
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((message) => {
            const statusMeta = STATUSES.find((s) => s.value === message.status) ?? STATUSES[0];
            return (
              <article key={message.id} className="admin-card">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.badge}`}>
                        {statusMeta.label}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {formatDateTime(message.created_at)}
                      </span>
                    </div>

                    <h2 className="mt-3 font-heading text-lg font-bold text-slate-900">
                      {message.subject || 'Website enquiry'}
                    </h2>

                    <div className="mt-2 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>
                          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">Name</span>
                          <span className="font-semibold text-slate-900">{message.name}</span>
                        </span>
                      </p>
                      <p className="flex items-start gap-2 text-sm text-slate-700">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>
                          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">Email</span>
                          <a href={`mailto:${message.email}`} className="font-semibold text-brand-blue hover:underline">
                            {message.email}
                          </a>
                        </span>
                      </p>
                      {message.phone ? (
                        <p className="flex items-start gap-2 text-sm text-slate-700">
                          <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          <span>
                            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Phone
                            </span>
                            <a href={telHref(message.phone)} className="font-semibold text-brand-blue hover:underline">
                              {message.phone}
                            </a>
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        <MessageSquare className="h-3.5 w-3.5" /> Message
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-slate-700">{message.message}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:w-64">
                    <a
                      href={`mailto:${message.email}?subject=${encodeURIComponent(
                        `Re: ${message.subject || 'Your enquiry to Creative Hands Academy'}`,
                      )}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-blue/30 bg-white px-3.5 py-2 text-xs font-semibold text-brand-blue transition hover:bg-brand-blueSoft"
                    >
                      <Mail className="h-3.5 w-3.5" /> Reply by email
                    </a>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Update status</p>
                    <ActionForm action={updateMessageStatusAction} compact>
                      <input type="hidden" name="id" value={message.id} />
                      <select name="status" defaultValue={message.status} aria-label="Message status" className="admin-input">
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
                      action={deleteMessageAction}
                      submitLabel="Delete message"
                      compact
                      confirmText={`Delete the message from ${message.name}? This cannot be undone.`}
                      submitClassName="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <input type="hidden" name="id" value={message.id} />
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
