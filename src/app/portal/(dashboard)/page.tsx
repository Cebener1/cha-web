import Link from 'next/link';
import {
  BookOpen,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  Megaphone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { PortalPageHeader, Panel, StatCard, Badge, Notice, EmptyState } from '@/components/portal/ui';
import { requirePortal } from '@/lib/portal/auth';
import { getPortalClient } from '@/lib/portal/scoped-client';
import { PORTAL_NAV, PORTAL_ROLE_LABELS, canAccessFeature, isFamilyRole, type PortalRole } from '@/lib/portal/access';
import { summariseStudentFees } from '@/lib/portal/fees';
import { summariseDailyCollection } from '@/lib/portal/daily-collection';
import { formatNaira, fullName, formatPortalDate } from '@/lib/portal/utils';
import type { FeeCategory, Payment, PortalAnnouncement, PortalStudent } from '@/lib/portal/types';

export const dynamic = 'force-dynamic';

export default async function PortalDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const session = await requirePortal();
  const role = session.profile.role as PortalRole;
  const { denied } = await searchParams;
  const supabase = await getPortalClient();
  const family = isFamilyRole(role);
  const firstName = (session.profile.full_name || session.profile.email || 'there').split(/\s+/)[0];
  const can = (feature: Parameters<typeof canAccessFeature>[1]) => canAccessFeature(role, feature);

  const announcementsPromise = supabase
    .from('portal_announcements')
    .select('*')
    .order('published_at', { ascending: false })
    .limit(3);

  const quickLinks = PORTAL_NAV.filter((item) => item.feature !== 'dashboard' && canAccessFeature(role, item.feature));

  if (family) {
    const [announcementsRes, studentsRes, categoriesRes, paymentsRes] = await Promise.all([
      announcementsPromise,
      supabase.from('students').select('*').order('first_name', { ascending: true }),
      supabase.from('fee_categories').select('*'),
      supabase.from('payments').select('*').eq('status', 'completed'),
    ]);
    const announcements = (announcementsRes.data ?? []) as PortalAnnouncement[];
    const students = (studentsRes.data ?? []) as PortalStudent[];
    const categories = (categoriesRes.data ?? []) as FeeCategory[];
    const payments = (paymentsRes.data ?? []) as Payment[];
    const summaries = students.map((student) => ({ student, summary: summariseStudentFees(student, categories, payments) }));
    const totalBalance = summaries.reduce((sum, item) => sum + item.summary.balance, 0);

    return (
      <div>
        <PortalPageHeader
          title={`Welcome, ${firstName}`}
          description={`${PORTAL_ROLE_LABELS[role]} dashboard · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
        />
        {denied ? <div className="mb-5"><Notice tone="amber">You do not have access to that area. The dashboard below shows the tools available to your role.</Notice></div> : null}

        <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-6 sm:gap-4 xl:grid-cols-4">
          <StatCard href="/portal/profile" label="Linked students" value={students.length} hint={students.map((s) => fullName(s)).join(', ') || 'Ask the school office to link your child'} icon={<GraduationCap className="h-4 w-4" />} />
          <StatCard href="/portal/fees" label="Outstanding fees" value={formatNaira(totalBalance)} hint="Based on active fee categories" tone={totalBalance > 0 ? 'orange' : 'green'} icon={<Wallet className="h-4 w-4" />} />
          <StatCard href="/portal/announcements" label="Announcements" value={announcements.length} hint="Latest school updates for you" tone="gold" icon={<Megaphone className="h-4 w-4" />} />
          <StatCard href="/portal#quick-links" label="Available tools" value={quickLinks.length} hint="For your role" tone="blue" icon={<Sparkles className="h-4 w-4" />} />
        </div>

        <div className="grid gap-3 sm:gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Panel title="Your students" description="Only records linked to your account are shown.">
            {summaries.length === 0 ? (
              <EmptyState icon={<GraduationCap className="h-5 w-5" />} title="No student is linked yet" description="Please contact the school office so your child’s record can be linked to your portal account." />
            ) : (
              <div className="space-y-3">
                {summaries.map(({ student, summary }) => (
                  <div key={student.id} className="rounded-xl border border-slate-200 p-3 sm:rounded-2xl sm:p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-heading text-sm font-bold text-slate-900">{fullName(student)}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {student.class_name} · {student.admission_no}
                        </p>
                      </div>
                      <Badge tone={summary.balance > 0 ? 'orange' : 'green'}>{summary.balance > 0 ? `${formatNaira(summary.balance)} outstanding` : 'Fees up to date'}</Badge>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-blue" style={{ width: `${summary.percentPaid}%` }} />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">{summary.percentPaid}% of billed fees paid</p>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Latest announcements" actions={<Link href="/portal/announcements" className="text-xs font-semibold text-brand-blue hover:underline">View all</Link>} collapsible>
            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500">No announcements for you yet. Check back soon.</p>
            ) : (
              <ul className="space-y-3">
                {announcements.map((item) => (
                  <li key={item.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{item.body}</p>
                    <p className="mt-1 text-[10px] text-slate-400">{formatPortalDate(item.published_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div id="quick-links" className="mt-4 scroll-mt-20 sm:mt-6">
          <Panel title="Quick links" collapsible>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              {quickLinks.map((item) => (
                <Link key={item.href} href={item.href} className="truncate rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:bg-brand-blueSoft/50 hover:text-brand-blue sm:px-4 sm:py-3 sm:text-sm">
                  {item.label}
                </Link>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    );
  }

  // Staff dashboard
  const [
    announcementsRes,
    studentsCountRes,
    admissionsCountRes,
    classesCountRes,
    subjectsCountRes,
    announcementsCountRes,
    categoriesRes,
    paymentsRes,
    staffCountRes,
    studentsDataRes,
  ] = await Promise.all([
    announcementsPromise,
    can('students') || can('fee-analytics')
      ? supabase.from('students').select('id', { count: 'exact', head: true }).eq('status', 'active')
      : Promise.resolve({ count: null }),
    can('admissions')
      ? supabase.from('admission_enquiries').select('id', { count: 'exact', head: true }).in('status', ['new', 'contacted', 'under_review', 'assessment'])
      : Promise.resolve({ count: null }),
    can('academics') ? supabase.from('classes').select('id', { count: 'exact', head: true }).eq('active', true) : Promise.resolve({ count: null }),
    can('academics') ? supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('active', true) : Promise.resolve({ count: null }),
    supabase.from('portal_announcements').select('id', { count: 'exact', head: true }),
    can('fee-analytics') ? supabase.from('fee_categories').select('*') : Promise.resolve({ data: [] }),
    can('fee-analytics') ? supabase.from('payments').select('*').eq('status', 'completed') : Promise.resolve({ data: [] }),
    role === 'school_admin' || role === 'super_admin'
      ? supabase.from('profiles').select('id', { count: 'exact', head: true }).in('role', ['school_admin', 'registrar', 'accountant', 'teacher', 'librarian', 'parent', 'student'])
      : Promise.resolve({ count: null }),
    can('fee-analytics')
      ? supabase.from('students').select('*').eq('status', 'active')
      : Promise.resolve({ data: [] }),
  ]);
  const announcements = (announcementsRes.data ?? []) as PortalAnnouncement[];

  let finance: { billed: number; collected: number; outstanding: number; todayCollected: number; todayCount: number } | null = null;
  if (can('fee-analytics')) {
    const categories = (categoriesRes.data ?? []) as FeeCategory[];
    const payments = (paymentsRes.data ?? []) as Payment[];
    const students = (studentsDataRes.data ?? []) as PortalStudent[];
    const totals = students.reduce(
      (acc, student) => {
        const summary = summariseStudentFees(student, categories, payments);
        return { billed: acc.billed + summary.total, collected: acc.collected + summary.paid, outstanding: acc.outstanding + summary.balance };
      },
      { billed: 0, collected: 0, outstanding: 0 },
    );
    const today = summariseDailyCollection(payments);
    finance = { ...totals, todayCollected: today.total, todayCount: today.count };
  }

  const setupIssues: string[] = [];
  if (role === 'super_admin' || role === 'school_admin') {
    if ((classesCountRes.count ?? 0) === 0) setupIssues.push('Add your school classes in Academic settings.');
    if ((subjectsCountRes.count ?? 0) === 0) setupIssues.push('Add subjects in Academic settings.');
    if ((staffCountRes.count ?? 0) <= 1) setupIssues.push('Create staff and family accounts in Team & accounts.');
    if ((announcementsCountRes.count ?? 0) === 0) setupIssues.push('Publish a first announcement to families.');
  }

  return (
    <div>
      <PortalPageHeader
        title={`Welcome, ${firstName}`}
        description={`${PORTAL_ROLE_LABELS[role]} overview · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
      />
      {denied ? <div className="mb-5"><Notice tone="amber">You do not have access to that area. The dashboard below shows the tools available to your role.</Notice></div> : null}

      {setupIssues.length > 0 ? (
        <div className="mb-6">
          <Notice tone="amber">
            <span className="font-bold">Portal setup checklist</span>
            <ul className="mt-1 list-inside list-disc space-y-0.5">
              {setupIssues.map((issue) => <li key={issue}>{issue}</li>)}
            </ul>
          </Notice>
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-6 sm:gap-4 xl:grid-cols-4">
        <StatCard href="/portal/students" label="Active students" value={studentsCountRes.count ?? '—'} hint="Enrolled and active" icon={<GraduationCap className="h-4 w-4" />} />
        {can('admissions') ? (
          <StatCard href="/portal/admissions" label="Open applications" value={admissionsCountRes.count ?? '—'} hint="New to assessment stage" tone="gold" icon={<ClipboardList className="h-4 w-4" />} />
        ) : (
          <StatCard href="/portal/announcements" label="Announcements" value={announcementsCountRes.count ?? '—'} hint="Published to the portal" tone="gold" icon={<Megaphone className="h-4 w-4" />} />
        )}
        {finance ? (
          <>
            <StatCard href="/portal/fee-analytics" label="Fees collected" value={formatNaira(finance.collected)} hint={`Billed: ${formatNaira(finance.billed)}`} tone="green" icon={<Wallet className="h-4 w-4" />} />
            <StatCard href="/portal/fees" label="Outstanding fees" value={formatNaira(finance.outstanding)} hint="Active students" tone="orange" icon={<TrendingUp className="h-4 w-4" />} />
          </>
        ) : can('academics') ? (
          <>
            <StatCard href="/portal/academics" label="Active classes" value={classesCountRes.count ?? '—'} hint="Academic settings" icon={<Users className="h-4 w-4" />} />
            <StatCard href="/portal/academics" label="Active subjects" value={subjectsCountRes.count ?? '—'} hint="Academic settings" tone="orange" icon={<BookOpen className="h-4 w-4" />} />
          </>
        ) : (
          <>
            <StatCard href="/portal/announcements" label="Announcements" value={announcementsCountRes.count ?? '—'} hint="Published to the portal" tone="gold" icon={<Megaphone className="h-4 w-4" />} />
            <StatCard href="/portal#quick-links" label="Available tools" value={quickLinks.length} hint="For your role" tone="blue" icon={<Sparkles className="h-4 w-4" />} />
          </>
        )}
      </div>

      {finance ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm sm:mb-6 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Wallet className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:text-[11px]">Fees Daily Collection · Today</p>
              <p className="font-heading text-lg font-extrabold leading-tight text-slate-900">
                {formatNaira(finance.todayCollected)}
                <span className="ml-2 text-[11px] font-medium text-slate-500">
                  {finance.todayCount} payment{finance.todayCount === 1 ? '' : 's'}
                </span>
              </p>
            </div>
          </div>
          <Link
            href="/portal/fees"
            className="text-xs font-semibold text-brand-blue transition hover:underline"
          >
            View daily collection →
          </Link>
        </div>
      ) : null}

      <div className="grid gap-3 sm:gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div id="quick-links" className="scroll-mt-20">
          <Panel title="Quick actions" description="The tools available to your role.">
            <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3">
              {quickLinks.slice(0, 12).map((item) => (
                <Link key={item.href} href={item.href} className="truncate rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:bg-brand-blueSoft/50 hover:text-brand-blue sm:px-4 sm:py-3 sm:text-sm">
                  {item.label}
                </Link>
              ))}
            </div>
            {role === 'super_admin' ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-blueSoft/60 px-3 py-2.5 text-[11px] text-brand-blue sm:mt-4 sm:px-4 sm:py-3 sm:text-xs">
                <ShieldCheck className="h-4 w-4 shrink-0" /> You also have access to the Website CMS from the top bar.
              </div>
            ) : null}
          </Panel>
        </div>

        <Panel collapsible title="Latest announcements" actions={<Link href="/portal/announcements" className="text-xs font-semibold text-brand-blue hover:underline">View all</Link>}>
          {announcements.length === 0 ? (
            <p className="text-sm text-slate-500">No announcements yet.</p>
          ) : (
            <ul className="space-y-3">
              {announcements.map((item) => (
                <li key={item.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{item.body}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{formatPortalDate(item.published_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {can('attendance') ? (
        <div className="mt-4 sm:mt-6">
          <Panel title="Daily attendance shortcut" description="Mark attendance for a class in a few clicks." collapsible defaultOpen={false}>
            <Link href="/portal/attendance" className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blueDark">
              <CalendarCheck className="h-4 w-4" /> Open attendance register
            </Link>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
