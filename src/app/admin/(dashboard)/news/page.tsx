import Link from 'next/link';
import { CalendarDays, Eye, EyeOff, Newspaper, Plus } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getNewsPosts } from '@/lib/content';
import { formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const STATUS_STYLES: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-700',
  scheduled: 'bg-amber-50 text-amber-700',
  draft: 'bg-slate-100 text-slate-500',
};

const STATUS_LABELS: Record<string, string> = {
  published: 'Published',
  scheduled: 'Scheduled',
  draft: 'Draft',
};

export default async function AdminNewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireStaff();
  const params = await searchParams;
  const statusFilter = (params.status ?? '').trim();
  const q = (params.q ?? '').trim();

  const supabase = await createClient();
  const allPosts = await getNewsPosts({ client: supabase });
  const posts = allPosts.filter((post) => {
    if (statusFilter && post.status !== statusFilter) return false;
    if (q) {
      const needle = q.toLowerCase();
      if (
        !post.title.toLowerCase().includes(needle) &&
        !(post.category ?? '').toLowerCase().includes(needle) &&
        !(post.excerpt ?? '').toLowerCase().includes(needle)
      ) {
        return false;
      }
    }
    return true;
  });

  const counts = {
    all: allPosts.length,
    published: allPosts.filter((p) => p.status === 'published').length,
    scheduled: allPosts.filter((p) => p.status === 'scheduled').length,
    draft: allPosts.filter((p) => p.status === 'draft').length,
  };

  const filterHref = (status: string) => {
    const usp = new URLSearchParams();
    if (status) usp.set('status', status);
    if (q) usp.set('q', q);
    const qs = usp.toString();
    return `/admin/news${qs ? `?${qs}` : ''}`;
  };

  return (
    <div>
      <AdminPageHeader
        title="News & Events"
        description="Write and publish school news, announcements and event updates. Drafts stay private until published."
        actions={
          <Link href="/admin/news/new" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">
            <Plus className="h-4 w-4" /> New Article
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { key: '', label: 'All', count: counts.all },
            { key: 'published', label: 'Published', count: counts.published },
            { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
            { key: 'draft', label: 'Drafts', count: counts.draft },
          ].map((tab) => (
            <Link
              key={tab.key || 'all'}
              href={filterHref(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.key
                  ? 'bg-brand-blue text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-blue hover:text-brand-blue'
              }`}
            >
              {tab.label} <span className="opacity-70">({tab.count})</span>
            </Link>
          ))}
        </div>
        <form method="get" action="/admin/news" className="flex items-center gap-2">
          {statusFilter ? <input type="hidden" name="status" value={statusFilter} /> : null}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search articles…"
            aria-label="Search articles"
            className="admin-input w-full sm:w-56"
          />
          <button type="submit" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:text-brand-blue">
            Search
          </button>
        </form>
      </div>

      {posts.length === 0 ? (
        <div className="admin-card text-center">
          <Newspaper className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 font-heading text-lg font-bold text-slate-900">
            {allPosts.length === 0 ? 'No news articles yet' : 'No articles match your filter'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
            {allPosts.length === 0
              ? 'The public News page shows a friendly “coming soon” message until you publish the first article.'
              : 'Try a different status or search term.'}
          </p>
          {allPosts.length === 0 ? (
            <Link href="/admin/news/new" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">
              <Plus className="h-4 w-4" /> Write the first article
            </Link>
          ) : (
            <Link href="/admin/news" className="btn-outline btn-sm mt-5">
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <div className="admin-card !p-0">
          <div className="hidden grid-cols-[1fr_auto_auto_auto] items-center gap-4 border-b border-slate-100 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-400 lg:grid">
            <span>Article</span>
            <span>Status</span>
            <span>Date</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {posts.map((post) => (
              <li key={post.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-base font-bold text-slate-900">{post.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono">/news/{post.slug}</span>
                    {post.category ? <span>• {post.category}</span> : null}
                    {post.published_at ? (
                      <span className="inline-flex items-center gap-1">
                        • <CalendarDays className="h-3 w-3" /> {formatDateTime(post.published_at)}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[post.status] || 'bg-slate-100 text-slate-500'}`}>
                    {post.status === 'draft' ? <EyeOff className="mr-1 inline h-3 w-3" /> : <Eye className="mr-1 inline h-3 w-3" />}
                    {STATUS_LABELS[post.status] || post.status}
                  </span>
                  <Link
                    href={`/admin/news/${post.id}`}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:text-brand-blue"
                  >
                    Edit
                  </Link>
                  {post.status === 'published' ? (
                    <Link
                      href={`/news/${post.slug}`}
                      target="_blank"
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:text-brand-blue"
                    >
                      View
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
