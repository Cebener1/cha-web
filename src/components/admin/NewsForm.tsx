'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Save } from 'lucide-react';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { slugify, toDateTimeLocal } from '@/lib/utils';
import type { NewsPost, NewsStatus } from '@/lib/types';
import { saveNewsAction } from '@/actions/news';

const STATUS_OPTIONS: { value: NewsStatus; label: string }[] = [
  { value: 'draft', label: 'Draft — not visible on the website' },
  { value: 'scheduled', label: 'Scheduled — publishes at the chosen date & time' },
  { value: 'published', label: 'Published — visible immediately' },
];

export function NewsForm({ post }: { post?: NewsPost }) {
  const [state, formAction, pending] = useActionState(saveNewsAction, { ok: false, message: '' });
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(post?.slug));
  const [status, setStatus] = useState<NewsStatus>(post?.status ?? 'draft');
  const [body, setBody] = useState(post?.body ?? '');
  const [publishedAt, setPublishedAt] = useState(toDateTimeLocal(post?.published_at));
  const lastOk = useRef(false);

  const effectiveSlug = slugTouched ? slug : slugify(title);
  const charCount = useMemo(() => body.trim().length, [body]);

  useEffect(() => {
    if (status === 'published' && state.ok && !lastOk.current) {
      // keep values; just leave a success state visible
    }
    lastOk.current = state.ok;
  }, [state, status]);

  const isPublishedLive = status === 'published' && !publishedAt;

  return (
    <form action={formAction} className="space-y-6">
      {post ? <input type="hidden" name="id" value={post.id} /> : null}

      {state.message ? (
        <p
          role="status"
          className={`flex items-start gap-2 rounded-xl px-3.5 py-3 text-sm font-medium ${
            state.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {state.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{state.message}</span>
        </p>
      ) : null}

      <section className="admin-card">
        <h2 className="font-heading text-lg font-bold text-slate-900">Article</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="news-title" className="admin-label">
              Title *
            </label>
            <input
              inputMode="text"
              id="news-title"
              name="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="admin-input"
              placeholder="e.g. Welcome to the new Creative Hands Academy website"
            />
          </div>

          <div>
            <label htmlFor="news-slug" className="admin-label">
              URL Slug
            </label>
            <input
              inputMode="text"
              id="news-slug"
              name="slug"
              value={effectiveSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              className="admin-input font-mono text-xs"
              placeholder="auto-generated-from-title"
            />
            <p className="mt-1 text-xs text-slate-500">
              Public address: <span className="font-mono">/news/{effectiveSlug || 'your-article'}</span>
            </p>
          </div>

          <div>
            <label htmlFor="news-category" className="admin-label">
              Category
            </label>
            <input
              inputMode="text"
              id="news-category"
              name="category"
              defaultValue={post?.category ?? ''}
              className="admin-input"
              placeholder="e.g. Announcements, Events, School News"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="news-excerpt" className="admin-label">
              Short Summary / Excerpt
            </label>
            <textarea
              id="news-excerpt"
              name="excerpt"
              rows={3}
              defaultValue={post?.excerpt ?? ''}
              className="admin-input"
              placeholder="A short teaser shown on the news list and in search results."
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="news-body" className="admin-label">
              Article Content *
            </label>
            <textarea
              id="news-body"
              name="body"
              rows={16}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="admin-input font-mono text-sm leading-7"
              placeholder={'Write the article here.\n\nSeparate paragraphs with a blank line.\n\nUse "## Heading" for sub-headings, "- " for bullet lists and "> " for quotes.'}
            />
            <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
              <span>
                Plain text with simple formatting: <span className="font-mono">## sub-heading</span>,{' '}
                <span className="font-mono">- bullet</span>, <span className="font-mono">&gt; quote</span>,{' '}
                <span className="font-mono">**bold**</span>, <span className="font-mono">[link](https://…)</span>
              </span>
              <span>{charCount.toLocaleString()} characters</span>
            </p>
          </div>

          <div className="md:col-span-2">
            <ImageUpload
              name="featured_image_url"
              label="Featured Image"
              defaultValue={post?.featured_image_url}
              previewClassName="aspect-[16/9] w-full rounded-xl object-cover"
              helpText="Recommended 1200×675. Shown on the news list, article page and social shares."
            />
          </div>
        </div>
      </section>

      <section className="admin-card">
        <h2 className="font-heading text-lg font-bold text-slate-900">Publishing</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="news-status" className="admin-label">
              Status *
            </label>
            <select
              id="news-status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as NewsStatus)}
              className="admin-input"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="news-published-at" className="admin-label">
              Publication Date &amp; Time
            </label>
            <input
              id="news-published-at"
              name="published_at"
              type="datetime-local"
              value={publishedAt}
              onChange={(e) => setPublishedAt(e.target.value)}
              className="admin-input"
            />
            <p className="mt-1 text-xs text-slate-500">
              {status === 'published' && !publishedAt
                ? 'Leave empty to publish immediately when saving.'
                : 'Required for scheduled articles. Hidden until this date and time for published articles.'}
            </p>
          </div>
          {isPublishedLive ? (
            <p className="md:col-span-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
              This article will go live as soon as you save.
            </p>
          ) : null}
        </div>
      </section>

      <section className="admin-card">
        <h2 className="font-heading text-lg font-bold text-slate-900">SEO</h2>
        <p className="mt-0.5 text-sm text-slate-500">Optional. If left empty, the title, summary and featured image are used.</p>
        <div className="mt-4 grid gap-4">
          <div>
            <label htmlFor="news-seo-title" className="admin-label">
              SEO Title
            </label>
            <input
              inputMode="text"
              id="news-seo-title"
              name="seo_title"
              defaultValue={post?.seo_title ?? ''}
              className="admin-input"
              maxLength={70}
              placeholder="Optional — defaults to the article title"
            />
          </div>
          <div>
            <label htmlFor="news-seo-desc" className="admin-label">
              Meta Description
            </label>
            <textarea
              id="news-seo-desc"
              name="seo_description"
              rows={2}
              defaultValue={post?.seo_description ?? ''}
              className="admin-input"
              maxLength={170}
              placeholder="Optional — defaults to the short summary"
            />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {pending ? 'Saving…' : status === 'published' ? 'Publish Article' : status === 'scheduled' ? 'Schedule Article' : 'Save Draft'}
        </button>
        <p className="text-xs text-slate-500">Changes are visible on the public website as soon as you save a published article.</p>
      </div>
    </form>
  );
}
