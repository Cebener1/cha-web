'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  LayoutDashboard,
  LayoutGrid,
  Library,
  LogOut,
  Mail,
  Medal,
  Megaphone,
  Menu,
  Monitor,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Tags,
  TrendingUp,
  Trophy,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { PORTAL_NAV, PORTAL_ROLE_LABELS, canAccessFeature, isPortalRole, type PortalNavItem, type PortalRole } from '@/lib/portal/access';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { DivisionSwitcher } from '@/components/portal/DivisionSwitcher';
import { DIVISION_LABELS, DIVISION_SHORT_LABELS, type Division } from '@/lib/portal/division-shared';

const ICONS: Record<string, typeof LayoutDashboard> = {
  'layout-dashboard': LayoutDashboard,
  megaphone: Megaphone,
  'graduation-cap': GraduationCap,
  'clipboard-list': ClipboardList,
  award: Award,
  'calendar-check': CalendarCheck,
  'calendar-days': CalendarDays,
  'sliders-horizontal': SlidersHorizontal,
  'book-open': BookOpen,
  'clipboard-pen': ClipboardCheck,
  'circle-help': HelpCircle,
  'monitor-check': Monitor,
  library: Library,
  'book-marked': BookMarked,
  'trending-up': TrendingUp,
  trophy: Trophy,
  medal: Medal,
  'heart-handshake': HeartHandshake,
  sparkles: Sparkles,
  wallet: Wallet,
  tags: Tags,
  'chart-column': BarChart3,
  'credit-card': CreditCard,
  mail: Mail,
  users: Users,
  'user-round': UserRound,
};

const GROUP_ORDER: PortalNavItem['group'][] = [
  'Overview',
  'Academics',
  'Learning',
  'Wellbeing',
  'Finance',
  'Administration',
  'Account',
];

export function PortalShell({
  profile,
  division = 'all',
  canSwitchDivision = false,
  children,
}: {
  profile: { full_name: string | null; email: string | null; role: string };
  division?: Division;
  canSwitchDivision?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const role = isPortalRole(profile.role) ? profile.role : null;
  const nav = role ? PORTAL_NAV.filter((item) => canAccessFeature(role, item.feature)) : [];
  const activeItem =
    nav.find((item) =>
      item.href === '/portal' ? pathname === '/portal' : pathname === item.href || pathname.startsWith(`${item.href}/`),
    ) || nav[0];
  const displayName = profile.full_name || profile.email || 'Portal user';
  const roleLabel = role ? PORTAL_ROLE_LABELS[role as PortalRole] : 'Portal user';

  async function signOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/portal/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-blue font-heading text-[11px] font-extrabold text-white">
            CHA
          </span>
          <span className="font-heading text-sm font-bold text-slate-900">School Portal</span>
          {division !== 'all' ? (
            <span className="rounded-full bg-brand-goldSoft px-2 py-0.5 text-[10px] font-bold text-brand-blue">
              {DIVISION_SHORT_LABELS[division]}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
            aria-label="Open portal menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)}>
          <aside
            className="flex h-full w-[286px] max-w-[88vw] flex-col bg-brand-blueDark text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="font-heading text-sm font-bold">CHA School Portal</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
                aria-label="Close portal menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="border-b border-white/10 px-4 py-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200/60">School section</p>
              {canSwitchDivision ? (
                <DivisionSwitcher active={division} tone="dark" />
              ) : (
                <p className="text-xs font-semibold text-white">{DIVISION_LABELS[division]}</p>
              )}
            </div>
            <SidebarNav nav={nav} pathname={pathname} />
            <div className="border-t border-white/10 p-4">
              <p className="truncate text-sm font-semibold text-white">{displayName}</p>
              <p className="truncate text-xs text-blue-200">{roleLabel}</p>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" /> {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[268px] shrink-0 flex-col bg-brand-blueDark text-white lg:flex">
          <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-xs font-extrabold text-brand-blueDark">
              CHA
            </span>
            <div>
              <p className="font-heading text-sm font-bold leading-tight">School Portal</p>
              <p className="text-[11px] text-blue-200">Creative Hands Academy</p>
            </div>
          </div>
          <div className="border-b border-white/10 px-4 py-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200/60">School section</p>
            {canSwitchDivision ? (
              <DivisionSwitcher active={division} tone="dark" />
            ) : (
              <p className="text-xs font-semibold text-white">{DIVISION_LABELS[division]}</p>
            )}
          </div>
          <SidebarNav nav={nav} pathname={pathname} />
          <div className="border-t border-white/10 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gold font-heading text-xs font-bold text-brand-blueDark">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{displayName}</p>
                <p className="truncate text-[11px] text-blue-200">{roleLabel}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" /> {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur lg:flex">
            <div>
              <p className="font-heading text-base font-bold text-slate-900">{activeItem?.label || 'School Portal'}</p>
              <p className="text-xs text-slate-500">Creative Hands Academy school portal</p>
            </div>
            <div className="flex items-center gap-3">
              {division !== 'all' ? (
                <span className="rounded-full bg-brand-goldSoft px-3 py-1 text-xs font-bold text-brand-blue">
                  {DIVISION_SHORT_LABELS[division]}
                </span>
              ) : null}
              <span className="rounded-full bg-brand-blueSoft px-3 py-1 text-xs font-semibold text-brand-blue">
                {roleLabel}
              </span>
              <ThemeToggle />
              {role === 'super_admin' ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blueSoft px-3.5 py-2 text-xs font-semibold text-brand-blue transition hover:bg-brand-blue hover:text-white"
                >
                  <Shield className="h-3.5 w-3.5" /> Website CMS
                </Link>
              ) : null}
              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:text-brand-blue"
              >
                View website <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </header>
          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}

function SidebarNav({ nav, pathname }: { nav: PortalNavItem[]; pathname: string }) {
  const groups = GROUP_ORDER.map((group) => ({
    group,
    items: nav.filter((item) => item.group === group),
  })).filter((g) => g.items.length > 0);

  return (
    <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4" aria-label="Portal navigation">
      {groups.map(({ group, items }) => (
        <div key={group}>
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200/60">{group}</p>
          <div className="space-y-0.5">
            {items.map((item) => {
              const Icon = ICONS[item.icon] || LayoutGrid;
              const active =
                item.href === '/portal'
                  ? pathname === '/portal'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-medium transition',
                    active
                      ? 'bg-gradient-to-r from-brand-gold to-brand-gold/80 font-semibold text-brand-blueDark shadow'
                      : 'text-blue-100/85 hover:bg-white/10 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
