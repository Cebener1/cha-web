'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  GraduationCap,
  Images,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Quote,
  Settings,
  Shield,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { ADMIN_NAV, ADMIN_NAV_GROUPS, ROLE_LABELS, adminNavGroup, roleCanAccess } from '@/lib/defaults';
import { createClient } from '@/lib/supabase/client';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { cn } from '@/lib/utils';
import type { AppRole } from '@/lib/types';

const ICONS: Record<string, typeof LayoutDashboard> = {
  'layout-dashboard': LayoutDashboard,
  'file-text': FileText,
  'graduation-cap': GraduationCap,
  sparkles: Sparkles,
  images: Images,
  newspaper: Newspaper,
  quote: Quote,
  users: UserRound,
  inbox: Inbox,
  mail: Mail,
  settings: Settings,
  shield: Shield,
};

const BOTTOM_PRIORITY = ['/admin/pages/home', '/admin/enquiries', '/admin/messages', '/admin/gallery', '/admin/news'];

function isActiveHref(href: string, pathname: string) {
  return href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`);
}

function groupId(group: string) {
  return `admin-group-${group.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function Avatar({ name, url, className }: { name: string; url?: string | null; className?: string }) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={name} className={cn('shrink-0 rounded-full object-cover ring-2 ring-brand-gold/70', className)} />
    );
  }
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-xs font-extrabold text-brand-blueDark', className)}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function AdminShell({
  profile,
  children,
}: {
  profile: { full_name: string | null; email: string | null; role: AppRole; avatar_url?: string | null };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const nav = useMemo(() => ADMIN_NAV.filter((item) => roleCanAccess(profile.role, item.minRole)), [profile.role]);
  const activeItem = nav.find((item) => isActiveHref(item.href, pathname));
  const dashboardItem = nav.find((item) => item.href === '/admin');
  const isDashboard = pathname === '/admin';
  const displayName = profile.full_name || profile.email || 'Staff member';

  const groups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((group) => ({
        group,
        items: nav.filter((item) => item.href !== '/admin' && adminNavGroup(item.href) === group),
      })).filter((group) => group.items.length > 0),
    [nav],
  );

  /** Refresh always opens only the group containing the current page. */
  const activeGroup =
    activeItem && activeItem.href !== '/admin'
      ? groups.find((group) => group.items.some((item) => isActiveHref(item.href, pathname)))?.group ?? null
      : null;
  const [openGroup, setOpenGroup] = useState<string | null>(activeGroup);

  useEffect(() => {
    setOpenGroup(activeGroup);
  }, [pathname, activeGroup]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const bottomItems = useMemo(() => {
    const picked: typeof nav = [];
    for (const href of BOTTOM_PRIORITY) {
      const item = nav.find((entry) => entry.href === href);
      if (item) picked.push(item);
      if (picked.length >= 3) break;
    }
    return picked;
  }, [nav]);

  async function signOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  }

  function renderSidebarBody() {
    return (
      <>
        {/* Dashboard stays pinned while the grouped list below scrolls. */}
        {dashboardItem ? (
          <div className="shrink-0 px-3 pb-2 pt-3">
            <Link
              href={dashboardItem.href}
              onClick={() => setOpen(false)}
              aria-current={isDashboard ? 'page' : undefined}
              className={cn(
                'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-300 active:scale-[0.98]',
                isDashboard
                  ? 'bg-gradient-to-r from-brand-gold to-brand-gold/85 text-brand-blueDark shadow-[0_14px_30px_-16px_rgba(245,180,0,0.9)]'
                  : 'bg-white/[0.06] text-blue-100 ring-1 ring-inset ring-white/10 hover:bg-white/[0.12] hover:text-white',
              )}
            >
              <LayoutDashboard className={cn('h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110', isDashboard ? 'text-brand-blueDark' : 'text-brand-gold')} />
              Dashboard
              {isDashboard ? (
                <span className="ml-auto rounded-full bg-brand-blueDark/10 px-2 py-0.5 text-[10px] font-bold">Home</span>
              ) : (
                <ChevronRight className="ml-auto h-4 w-4 text-blue-200/60 transition group-hover:translate-x-0.5 group-hover:text-white" />
              )}
            </Link>
          </div>
        ) : null}

        <nav
          className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain px-3 pb-4 pt-1"
          aria-label="Admin navigation"
        >
          {groups.map(({ group, items }) => {
            const isOpen = openGroup === group;
            const hasActive = items.some((item) => isActiveHref(item.href, pathname));
            return (
              <div key={group}>
                <button
                  type="button"
                  onClick={() => setOpenGroup((current) => (current === group ? null : group))}
                  aria-expanded={isOpen}
                  aria-controls={groupId(group)}
                  className={cn(
                    'side-link flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] transition',
                    isOpen
                      ? 'bg-white/10 text-white'
                      : hasActive
                        ? 'text-brand-gold hover:bg-white/5'
                        : 'text-blue-200/65 hover:bg-white/5 hover:text-white',
                  )}
                >
                  <span className="flex items-center gap-2">
                    {group}
                    {hasActive && !isOpen ? <span className="h-1.5 w-1.5 rounded-full bg-brand-gold shadow-[0_0_0_3px_rgba(245,180,0,0.18)]" /> : null}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-blue-100">{items.length}</span>
                    <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-300', isOpen && 'rotate-180')} />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={groupId(group)}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="mt-1 space-y-0.5 pl-2 pt-0.5">
                        {items.map((item) => {
                          const Icon = ICONS[item.icon] || LayoutDashboard;
                          const active = isActiveHref(item.href, pathname);
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setOpen(false)}
                              aria-current={active ? 'page' : undefined}
                              className={cn(
                                'side-link flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium',
                                active
                                  ? 'bg-gradient-to-r from-brand-gold to-brand-gold/80 font-semibold text-brand-blueDark shadow'
                                  : 'text-blue-100/85 hover:bg-white/10 hover:text-white',
                              )}
                            >
                              <Icon className="h-4 w-4 shrink-0" />
                              <span className="truncate">{item.label}</span>
                              {active ? <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-brand-blueDark/60" /> : null}
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3.5">
          <div className="flex items-center gap-3 px-1">
            <Avatar name={displayName} url={profile.avatar_url} className="h-10 w-10 text-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{displayName}</p>
              <p className="truncate text-[11px] text-blue-200">{ROLE_LABELS[profile.role]}</p>
            </div>
          </div>
          <Link
            href="/portal/profile"
            onClick={() => setOpen(false)}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-xs font-semibold text-blue-100 transition hover:bg-white/[0.14] hover:text-white"
          >
            <UserRound className="h-4 w-4" /> My portal profile
          </Link>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-[0.98] disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" /> {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-xl lg:hidden">
        <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-blueMid font-heading text-[11px] font-extrabold text-white shadow-soft">
            CHA
          </span>
          <span className="min-w-0">
            <span className="block truncate font-heading text-sm font-bold leading-tight text-slate-900">
              {activeItem?.label || 'Admin CMS'}
            </span>
            <span className="block truncate text-[10px] text-slate-500">Website admin</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5">
          <ThemeToggle className="h-9 w-9 rounded-xl" />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="tap-highlight-none flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition active:scale-95"
            aria-label="Open admin menu"
            aria-expanded={open}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full w-[290px] max-w-[88vw] flex-col bg-brand-blueDark text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              aria-label="Admin menu"
            >
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
                <span className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-[10px] font-extrabold text-brand-blueDark">
                    CHA
                  </span>
                  <span className="font-heading text-sm font-bold">Admin CMS</span>
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
                  aria-label="Close admin menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSidebarBody()}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col overflow-hidden bg-brand-blueDark text-white lg:flex">
          <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-[11px] font-extrabold text-brand-blueDark shadow-gold">
              CHA
            </span>
            <div className="min-w-0">
              <p className="font-heading text-sm font-bold leading-tight">Admin CMS</p>
              <p className="truncate text-[11px] text-blue-200">Creative Hands Academy</p>
            </div>
          </div>
          {renderSidebarBody()}
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-6 backdrop-blur-xl lg:flex">
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-bold text-slate-900">{activeItem?.label || 'Admin'}</p>
              <p className="truncate text-xs text-slate-500">{isDashboard ? 'Manage the Creative Hands Academy website' : 'Website content management'}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="hidden rounded-full bg-brand-goldSoft px-3 py-1 text-xs font-bold text-brand-blue xl:inline-flex">
                {ROLE_LABELS[profile.role]}
              </span>
              <ThemeToggle />
              {profile.role === 'super_admin' ? (
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blueSoft px-3.5 py-2 text-xs font-semibold text-brand-blue transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-blue hover:text-white hover:shadow-soft"
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> School portal
                </Link>
              ) : null}
              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-blue hover:text-brand-blue hover:shadow-sm"
              >
                View website <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </header>
          <main className="p-3.5 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] sm:p-6 lg:p-8 lg:pb-8">
            <div key={pathname} className="page-enter mx-auto w-full max-w-[1500px]">
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Admin quick navigation"
        className="mobile-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-1.5 shadow-[0_-10px_30px_-24px_rgba(10,30,92,0.45)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around gap-0.5">
          {dashboardItem ? <BottomLink href={dashboardItem.href} label="Dashboard" icon={LayoutDashboard} active={isDashboard} /> : null}
          {bottomItems.map((item) => (
            <BottomLink
              key={item.href}
              href={item.href}
              label={item.label.split(' ')[0]}
              icon={ICONS[item.icon] || LayoutDashboard}
              active={isActiveHref(item.href, pathname)}
            />
          ))}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="tap-highlight-none relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold text-slate-500 transition active:scale-95"
            aria-label="Open all admin pages"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Menu className="h-4 w-4" />
            </span>
            More
          </button>
        </div>
      </nav>
    </div>
  );
}

function BottomLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'tap-highlight-none relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-all duration-300 active:scale-95',
        active ? 'text-brand-blue' : 'text-slate-500 hover:text-brand-blue',
      )}
    >
      {active ? <span className="absolute -top-1.5 h-1 w-7 rounded-full bg-gradient-to-r from-brand-gold to-brand-orange" /> : null}
      <span
        className={cn(
          'flex h-7 w-7 items-center justify-center rounded-xl transition-all duration-300',
          active ? 'bg-gradient-to-br from-brand-blue to-brand-blueMid text-white shadow-soft' : 'bg-slate-100 text-slate-600',
        )}
      >
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}
