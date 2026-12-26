import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  GraduationCap,
  Images,
  Inbox,
  Mail,
  Newspaper,
  Quote,
  Settings,
  Shield,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { requireStaff } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getSettings } from '@/lib/content';
import { ROLE_LABELS } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

async function countRows(table: string) {
  try {
    const supabase = await createClient();
    const { count } = await supabase.from(table).select('*', { count: 'exact', head: true });
    return count ?? 0;
  } catch {
    return 0;
  }
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const [{ profile }, params] = await Promise.all([requireStaff(), searchParams]);
  const supabase = await createClient();

  const [
    newEnquiries,
    newMessages,
    newsCount,
    publishedNews,
    galleryCount,
    placeholderCount,
    programmeCount,
    testimonialCount,
    leadershipCount,
    activityCount,
  ] = await Promise.all([
    supabase.from('admission_enquiries').select('*', { count: 'exact', head: true }).eq('status', 'new').then((r) => r.count ?? 0),
    supabase.from('contact_messages').select('*', { count: 'exact', head: true }).eq('status', 'new').then((r) => r.count ?? 0),
    countRows('news_posts'),
    supabase.from('news_posts').select('*', { count: 'exact', head: true }).eq('status', 'published').then((r) => r.count ?? 0),
    countRows('gallery_images'),
    supabase.from('gallery_images').select('*', { count: 'exact', head: true }).eq('is_placeholder', true).then((r) => r.count ?? 0),
    countRows('academic_programmes'),
    countRows('testimonials'),
    countRows('leadership_profiles'),
    countRows('student_life_activities'),
  ]);

  const settings = await getSettings(supabase);
  const role = profile.role;
  const canManage = role === 'super_admin' || role === 'website_admin';
  const isSuper = role === 'super_admin';

  const checklist = [
    {
      ok: Boolean(settings.logo_url),
      label: 'Official school logo uploaded',
      hint: 'Add the original logo in Site settings → Branding.',
      href: '/admin/settings',
      show: true,
    },
    {
      ok: programmeCount > 0,
      label: 'Academic programmes configured',
      hint: 'Add confirmed school levels, programmes, curriculum and learning objectives.',
      href: '/admin/academics',
      show: true,
    },
    {
      ok: leadershipCount > 0,
      label: 'Leadership profiles added',
      hint: 'Add confirmed management names, roles and photos.',
      href: '/admin/leadership',
      show: true,
    },
    {
      ok: testimonialCount > 0,
      label: 'Parent testimonials published',
      hint: 'Only publish testimonials with the parent’s permission.',
      href: '/admin/testimonials',
      show: true,
    },
    {
      ok: activityCount > 0,
      label: 'Confirmed student activities published',
      hint: 'Add only activities confirmed by the school.',
      href: '/admin/student-life',
      show: true,
    },
    {
      ok: galleryCount - placeholderCount > 0,
      label: 'Official school photographs uploaded',
      hint: 'Replace illustrative placeholders with genuine school photographs in the Gallery.',
      href: '/admin/gallery',
      show: true,
    },
    {
      ok: publishedNews > 0,
      label: 'News or announcement published',
      hint: 'Publish a welcome article or important announcement.',
      href: '/admin/news/new',
      show: true,
    },
    {
      ok: Boolean(settings.email),
      label: 'School email address added',
      hint: 'Add a confirmed school email address in Site settings.',
      href: '/admin/settings',
      show: canManage,
    },
    {
      ok: Boolean(settings.seo_description),
      label: 'SEO description configured',
      hint: 'Review the site SEO title and description in Site settings.',
      href: '/admin/settings',
      show: canManage,
    },
  ].filter((item) => item.show);
  const doneCount = checklist.filter((item) => item.ok).length;

  const stats = [
    { label: 'New admission enquiries', value: newEnquiries, icon: Inbox, href: canManage ? '/admin/enquiries' : '', color: 'bg-brand-blueSoft text-brand-blue' },
    { label: 'New contact messages', value: newMessages, icon: Mail, href: canManage ? '/admin/messages' : '', color: 'bg-brand-goldSoft text-brand-blue' },
    { label: 'News articles', value: newsCount, icon: Newspaper, href: '/admin/news', color: 'bg-brand-orangeSoft text-brand-orange' },
    { label: 'Gallery images', value: galleryCount, icon: Images, href: '/admin/gallery', color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Academic programmes', value: programmeCount, icon: GraduationCap, href: '/admin/academics', color: 'bg-purple-50 text-purple-600' },
    { label: 'Testimonials', value: testimonialCount, icon: Quote, href: '/admin/testimonials', color: 'bg-rose-50 text-rose-600' },
  ];

  const quickLinks = [
    { href: '/admin/pages/home', label: 'Edit homepage', icon: FileText, show: true },
    { href: '/admin/academics', label: 'Manage programmes', icon: GraduationCap, show: true },
    { href: '/admin/gallery', label: 'Manage gallery', icon: Images, show: true },
    { href: '/admin/news/new', label: 'Write an article', icon: Newspaper, show: true },
    { href: '/admin/student-life', label: 'Student activities', icon: Sparkles, show: true },
    { href: '/admin/leadership', label: 'Leadership profiles', icon: UserRound, show: true },
    { href: '/admin/enquiries', label: 'Admission enquiries', icon: Inbox, show: canManage },
    { href: '/admin/settings', label: 'Website settings', icon: Settings, show: canManage },
    { href: '/admin/users', label: 'Users & roles', icon: Shield, show: isSuper },
  ].filter((link) => link.show);

  return (
    <div>
      <AdminPageHeader
        title={`Welcome, ${profile.full_name?.split(' ')[0] || 'there'}`}
        description={`You are signed in as ${ROLE_LABELS[role]}. Everything you publish here updates the public website.`}
      />

      {params.denied ? (
        <div className="mb-6 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {params.denied === 'super_admin'
            ? 'Only a Super Administrator can open that page.'
            : 'Your role does not have access to that page.'}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-3">
        {stats.map((stat) => {
          const content = (
            <div className="admin-card flex h-full items-center justify-between gap-2 transition hover:-translate-y-0.5 hover:shadow-md sm:gap-4">
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">{stat.label}</p>
                <p className="mt-1 font-heading text-xl font-extrabold text-slate-900 sm:mt-2 sm:text-3xl">{stat.value}</p>
              </div>
              <span className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:flex ${stat.color}`}>
                <stat.icon className="h-5 w-5" />
              </span>
            </div>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href}>
              {content}
            </Link>
          ) : (
            <div key={stat.label}>{content}</div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 sm:mt-8 sm:gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <section className="admin-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-900">Content checklist</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Items that need confirmed information from school management.
              </p>
            </div>
            <span className="rounded-full bg-brand-blueSoft px-3 py-1 text-xs font-bold text-brand-blue">
              {doneCount} of {checklist.length} complete
            </span>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-blue to-brand-gold transition-all"
              style={{ width: `${Math.round((doneCount / Math.max(checklist.length, 1)) * 100)}%` }}
            />
          </div>
          <ul className="mt-5 space-y-2.5">
            {checklist.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 px-3.5 py-3 transition hover:border-brand-line hover:bg-slate-50"
                >
                  <span className="flex items-start gap-2.5">
                    {item.ok ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300" />
                    )}
                    <span>
                      <span className={`block text-sm font-semibold ${item.ok ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                        {item.label}
                      </span>
                      {!item.ok ? <span className="mt-0.5 block text-xs leading-5 text-slate-500">{item.hint}</span> : null}
                    </span>
                  </span>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="admin-card">
            <h2 className="font-heading text-lg font-bold text-slate-900">Quick actions</h2>
            <div className="mt-4 grid gap-2">
              {quickLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-blue hover:bg-brand-blueSoft/50 hover:text-brand-blue"
                >
                  <span className="flex items-center gap-2.5">
                    <link.icon className="h-4 w-4" /> {link.label}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-gradient-to-br from-brand-blue to-brand-blueMid p-5 text-white shadow-soft">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-gold" />
              <h2 className="font-heading text-base font-bold text-white">Your role: {ROLE_LABELS[role]}</h2>
            </div>
            <p className="mt-2 text-xs leading-6 text-blue-100/90">
              {role === 'super_admin' && 'Full access: content, enquiries, settings and user management.'}
              {role === 'website_admin' && 'You can manage all website content, enquiries, messages and site settings.'}
              {role === 'content_editor' && 'You can manage website content, gallery, news, testimonials and leadership profiles.'}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
