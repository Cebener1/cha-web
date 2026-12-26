import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Newspaper, Search } from 'lucide-react';
import { PageHero } from '@/components/public/PageHero';
import { Reveal } from '@/components/ui/Reveal';
import { getBlockMap, getNewsPosts } from '@/lib/content';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'News & Events',
  description:
    'The latest news, announcements and events from Creative Hands Academy, Oye-Ekiti, Ekiti State.',
};

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? '').trim();
  const category = (params.category ?? '').trim();

  const [blocks, allPosts, posts] = await Promise.all([
    getBlockMap('news'),
    getNewsPosts(),
    getNewsPosts({ search: q || undefined, category: category || undefined }),
  ]);
  const intro = blocks.intro;
  const categories = Array.from(new Set(allPosts.map((p) => p.category).filter(Boolean))) as string[];

  const buildHref = (next: { q?: string; category?: string }) => {
    const usp = new URLSearchParams();
    if (next.q) usp.set('q', next.q);
    if (next.category) usp.set('category', next.category);
    const qs = usp.toString();
    return `/news${qs ? `?${qs}` : ''}`;
  };

  return (
    <>
      <PageHero eyebrow="News & Events" title={intro?.title || 'News & Announcements'} subtitle={intro?.subtitle || 'Stay up to date with Creative Hands Academy'} />

      <section className="section">
        <div className="container-x">
          <div className="mx-auto max-w-4xl">
            {intro?.body ? <p className="mb-8 text-center text-[15px] leading-8 text-brand-muted">{intro.body}</p> : null}

            <form method="get" action="/news" className="mx-auto flex max-w-xl items-center gap-2 rounded-full border border-brand-blue/15 bg-white p-2 shadow-soft transition-all duration-300 focus-within:border-brand-blue/40 focus-within:shadow-card">
              <Search className="ml-3 h-4 w-4 shrink-0 text-brand-muted" />
              <label htmlFor="news-search" className="sr-only">
                Search news
              </label>
              <input
                id="news-search"
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Search news and announcements…"
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-brand-ink outline-none placeholder:text-slate-400"
              />
              {category ? <input type="hidden" name="category" value={category} /> : null}
              <button type="submit" className="btn-primary btn-sm shrink-0">
                Search
              </button>
            </form>

            {categories.length > 0 ? (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Link
                  href={buildHref({ q: q || undefined })}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    !category ? 'bg-brand-blue text-white shadow-soft' : 'bg-brand-blueSoft text-brand-blue ring-1 ring-inset ring-brand-blue/10 hover:-translate-y-0.5 hover:bg-blue-100'
                  }`}
                >
                  All
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat}
                    href={buildHref({ q: q || undefined, category: cat })}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      category === cat ? 'bg-brand-blue text-white shadow-soft' : 'bg-brand-blueSoft text-brand-blue ring-1 ring-inset ring-brand-blue/10 hover:-translate-y-0.5 hover:bg-blue-100'
                    }`}
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {posts.length === 0 ? (
            <div className="mx-auto mt-12 max-w-xl rounded-3xl border-2 border-dashed border-brand-blue/25 bg-white p-8 text-center shadow-soft">
              <Newspaper className="mx-auto h-10 w-10 text-brand-blue/60" />
              <h3 className="mt-3 text-xl font-bold">
                {q || category ? 'No matching articles found' : 'News & announcements coming soon'}
              </h3>
              <p className="mt-2 text-sm leading-7 text-brand-muted">
                {q || category
                  ? 'Try a different search term or browse all news.'
                  : 'School news, announcements and upcoming events will be published here.'}
              </p>
              {q || category ? (
                <Link href="/news" className="btn-outline btn-sm mt-5">
                  Clear filters
                </Link>
              ) : null}
            </div>
          ) : (
            <>
              {(q || category) ? (
                <p className="mt-8 text-center text-sm text-brand-muted">
                  Showing {posts.length} {posts.length === 1 ? 'article' : 'articles'}
                  {q ? ` for “${q}”` : ''}
                  {category ? ` in ${category}` : ''}.
                </p>
              ) : null}
              <div className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((post, idx) => (
                  <Reveal key={post.id} delay={Math.min(idx * 0.06, 0.3)}>
                    <article className="site-card group flex h-full flex-col overflow-hidden">
                      <Link href={`/news/${post.slug}`} className="img-zoom block overflow-hidden">
                        {post.featured_image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.featured_image_url}
                            alt={post.title}
                            loading="lazy"
                            className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-52 items-center justify-center bg-gradient-to-br from-brand-blue to-brand-blueMid">
                            <Newspaper className="h-12 w-12 text-brand-gold transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110" />
                          </div>
                        )}
                      </Link>
                      <div className="flex flex-1 flex-col p-6">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-muted">
                          {post.category ? (
                            <span className="rounded-full bg-brand-goldSoft px-3 py-1 text-brand-blue ring-1 ring-inset ring-brand-gold/50">{post.category}</span>
                          ) : null}
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5" /> {formatDate(post.published_at || post.created_at)}
                          </span>
                        </div>
                        <h2 className="mt-3 text-xl font-bold leading-snug">
                          <Link href={`/news/${post.slug}`} className="transition hover:text-brand-blue">
                            {post.title}
                          </Link>
                        </h2>
                        {post.excerpt ? <p className="mt-2 line-clamp-3 text-sm leading-7 text-brand-muted">{post.excerpt}</p> : null}
                        <Link
                          href={`/news/${post.slug}`}
                          className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-brand-blue transition hover:gap-2.5"
                        >
                          Read article <ArrowRight className="arrow-slide h-4 w-4" />
                        </Link>
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
