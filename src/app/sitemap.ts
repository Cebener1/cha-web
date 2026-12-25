import type { MetadataRoute } from 'next';
import { getNewsPosts } from '@/lib/content';
import { getSiteUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const staticRoutes = ['', '/about', '/academics', '/admissions', '/boarding', '/student-life', '/gallery', '/news', '/contact'];
  const now = new Date();
  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${base}${route}`,
    lastModified: now,
    changeFrequency: (route === '' || route === '/news' ? 'weekly' : 'monthly') as 'weekly' | 'monthly',
    priority: route === '' ? 1 : route === '/admissions' ? 0.9 : 0.7,
  }));

  const posts = await getNewsPosts();
  for (const post of posts) {
    entries.push({
      url: `${base}/news/${post.slug}`,
      lastModified: new Date(post.updated_at || post.published_at || post.created_at || now),
      changeFrequency: 'monthly',
      priority: 0.6,
    });
  }
  return entries;
}
