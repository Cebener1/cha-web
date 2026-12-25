import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, ExternalLink } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ActionForm } from '@/components/admin/ActionForm';
import { NewsForm } from '@/components/admin/NewsForm';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { deleteNewsAction } from '@/actions/news';
import type { NewsPost } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminEditArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireStaff();
  const [{ id }, search] = await Promise.all([params, searchParams]);

  const supabase = await createClient();
  const { data } = await supabase.from('news_posts').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const post = data as NewsPost;

  return (
    <div>
      <AdminPageHeader
        title="Edit Article"
        description={`Editing “${post.title}”.`}
        actions={
          <>
            <Link href="/admin/news" className="btn-outline btn-sm">
              <ArrowLeft className="h-4 w-4" /> All articles
            </Link>
            {post.status === 'published' ? (
              <Link href={`/news/${post.slug}`} target="_blank" className="btn-primary btn-sm">
                View live <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </>
        }
      />

      {search.saved ? (
        <p className="mb-5 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> Article saved. You can keep editing below.
        </p>
      ) : null}

      <NewsForm post={post} />

      <div className="mt-8 rounded-2xl border border-red-200 bg-white p-5">
        <h2 className="font-heading text-base font-bold text-slate-900">Danger zone</h2>
        <p className="mt-1 text-sm text-slate-500">Deleting an article permanently removes it from the website.</p>
        <ActionForm
          action={deleteNewsAction}
          submitLabel="Delete Article"
          confirmText={`Delete “${post.title}”? This cannot be undone.`}
          submitClassName="mt-3 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
        >
          <input type="hidden" name="id" value={post.id} />
        </ActionForm>
      </div>
    </div>
  );
}
