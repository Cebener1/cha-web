import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CalendarDays, Newspaper } from 'lucide-react';
import { ArticleBody } from '@/components/public/ArticleBody';
import { ShareButtons } from '@/components/public/ShareButtons';
import { getNewsPost, getNewsPosts } from '@/lib/content';
import { formatDate, getSiteUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsPost(slug);
  if (!post) return { title: 'Article not found' };
  const title = post.seo_title || post.title;
  const description = post.seo_description || post.excerpt || undefined;
  const url = `${getSiteUrl()}/news/${post.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title,
      description,
      publishedTime: post.published_at || undefined,
      images: post.featured_image_url ? [{ url: post.featured_image_url, alt: post.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: post.featured_image_url ? [post.featured_image_url] : undefined,
    },
  };
}

export default async function NewsArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getNewsPost(slug);
  if (!post) notFound();

  const related = (await getNewsPosts({ limit: 4 })).filter((p) => p.id !== post.id).slice(0, 3);
  const publishedDate = post.published_at || post.created_at;
  const url = `${getSiteUrl()}/news/${post.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: post.seo_description || post.excerpt || undefined,
    datePublished: post.published_at || undefined,
    dateModified: post.updated_at || post.published_at || undefined,
    image: post.featured_image_url ? [post.featured_image_url] : undefined,
    articleSection: post.category || undefined,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    publisher: { '@type': 'School', name: 'Creative Hands Academy' },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="bg-hero-glow text-white">
        <div className="container-x py-14 sm:py-16">
          <Link href="/news" className="group inline-flex items-center gap-2 text-sm font-semibold text-blue-100 transition hover:text-brand-gold">
            <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" /> Back to News
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold">
            {post.category ? (
              <span className="rounded-full bg-brand-gold px-3 py-1 text-brand-blueDark">{post.category}</span>
            ) : null}
            <span className="inline-flex items-center gap-1.5 text-blue-100">
              <CalendarDays className="h-4 w-4" /> {formatDate(publishedDate)}
            </span>
          </div>
          <h1 className="mt-4 max-w-4xl text-3xl font-extrabold leading-[1.12] text-white sm:text-5xl">{post.title}</h1>
          {post.excerpt ? <p className="mt-4 max-w-3xl text-base leading-8 text-blue-100/90 sm:text-lg">{post.excerpt}</p> : null}
        </div>
        <div className="h-8 w-full overflow-hidden sm:h-10" aria-hidden="true">
          <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="h-full w-full fill-white">
            <path d="M0,32 C240,64 480,0 720,18 C960,36 1200,60 1440,22 L1440,60 L0,60 Z" />
          </svg>
        </div>
      </section>

      <article className="section pt-10 sm:pt-12">
        <div className="container-x">
          <div className="mx-auto max-w-3xl">
            {post.featured_image_url ? (
              <div className="img-zoom mb-8 rounded-[2rem] border border-brand-blue/15 bg-brand-blueSoft p-2 shadow-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={post.featured_image_url} alt={post.title} className="aspect-[16/9] w-full rounded-[1.6rem] object-cover" />
              </div>
            ) : (
              <div className="mb-8 flex h-48 items-center justify-center rounded-[2rem] bg-gradient-to-br from-brand-blue to-brand-blueMid shadow-card">
                <Newspaper className="h-14 w-14 text-brand-gold" />
              </div>
            )}

            <ArticleBody body={post.body} />

            <div className="mt-10">
              <ShareButtons title={post.title} path={`/news/${post.slug}`} />
            </div>
          </div>

          {related.length > 0 ? (
            <div className="mx-auto mt-16 max-w-5xl">
              <h2 className="text-2xl font-bold">More from Creative Hands Academy</h2>
              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={`/news/${item.slug}`}
                    className="group site-card block p-6"
                  >
                    <span className="inline-flex rounded-full bg-brand-goldSoft px-3 py-1 text-xs font-semibold text-brand-blue ring-1 ring-inset ring-brand-gold/50">{item.category || 'News'}</span>
                    <h3 className="mt-2 text-lg font-bold leading-snug transition group-hover:text-brand-blue">{item.title}</h3>
                    <p className="mt-2 flex items-center justify-between text-xs text-brand-muted">
                      {formatDate(item.published_at || item.created_at)}
                      <ArrowRight className="arrow-slide h-4 w-4 text-brand-blue" />
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </article>
    </>
  );
}
