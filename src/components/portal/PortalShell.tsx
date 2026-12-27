'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import { PORTAL_NAV, PORTAL_ROLE_LABELS, canAccessFeature, isPortalRole, type PortalNavItem, type PortalRole } from '@/lib/portal/access';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { DivisionSwitcher } from '@/components/portal/DivisionSwitcher';
import { PortalFeedbackHost } from '@/components/portal/PortalFeedback';
import { portalIcon } from '@/components/portal/PortalIcon';
import { DIVISION_LABELS, DIVISION_SHORT_LABELS, type Division } from '@/lib/portal/division-shared';
import { CHA_IMAGES } from '@/lib/images';

const GROUP_ORDER: PortalNavItem['group'][] = [
  'Overview',
  'Academics',
  'Learning',
  'Wellbeing',
  'Finance',
  'Administration',
  'Account',
];

const BOTTOM_PRIORITY = ['students', 'results', 'lms', 'fees', 'team', 'attendance', 'library', 'announcements'];

function isItemActive(item: PortalNavItem, pathname: string) {
  return item.href === '/portal'
    ? pathname === '/portal'
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function groupId(group: string) {
  return `portal-group-${group.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function Avatar({
  name,
  url,
  className,
  shape = 'circle',
  ring = true,
}: {
  name: string;
  url?: string | null;
  className?: string;
  shape?: 'circle' | 'square';
  ring?: boolean;
}) {
  const radius = shape === 'square' ? 'rounded-xl' : 'rounded-full';
  const ringClass = ring ? 'ring-2 ring-brand-gold/70' : '';
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={name} className={cn('shrink-0 object-cover', radius, ringClass, className)} />
    );
  }
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-xs font-extrabold text-brand-blueDark',
        radius,
        ringClass,
        className,
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Top-right avatar trigger and dropdown: profile, announcements and sign out. */
function ProfileMenu({
  displayName,
  email,
  roleLabel,
  avatarUrl,
  canSeeAnnouncements,
  signingOut,
  onSignOut,
}: {
  displayName: string;
  email: string | null;
  roleLabel: string;
  avatarUrl?: string | null;
  canSeeAnnouncements: boolean;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        className="tap-highlight-none flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-slate-600 transition hover:border-brand-blue/40 hover:bg-brand-blueSoft active:scale-[0.97]"
      >
        <Avatar name={displayName} url={avatarUrl} shape="square" ring={false} className="h-8 w-8 text-xs" />
        <ChevronDown
          className={cn('mr-0.5 h-3.5 w-3.5 shrink-0 transition-transform duration-200', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            aria-label="Account menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 origin-top-right overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_22px_50px_-20px_rgba(3,10,35,0.55)]"
          >
            <div className="flex items-center gap-3 px-2.5 py-2.5">
              <Avatar name={displayName} url={avatarUrl} shape="square" className="h-10 w-10 text-sm" />
              <span className="min-w-0">
                <span className="block truncate font-heading text-sm font-bold text-slate-900">{displayName}</span>
                {email ? <span className="block truncate text-[11px] text-slate-500">{email}</span> : null}
                <span className="mt-1 inline-flex rounded-full bg-brand-goldSoft px-2 py-0.5 text-[10px] font-bold text-brand-blue">
                  {roleLabel}
                </span>
              </span>
            </div>
            <div className="my-1 h-px bg-slate-100" />
            <Link
              role="menuitem"
              href="/portal/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-slate-100 hover:text-brand-blue"
            >
              <Settings className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" /> My profile
            </Link>
            {canSeeAnnouncements ? (
              <Link
                role="menuitem"
                href="/portal/announcements"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-slate-100 hover:text-brand-blue"
              >
                <Megaphone className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" /> Announcements
              </Link>
            ) : null}
            <div className="my-1 h-px bg-slate-100" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              disabled={signingOut}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function PortalShell({
  profile,
  division = 'all',
  canSwitchDivision = false,
  logoUrl,
  children,
}: {
  profile: { full_name: string | null; email: string | null; role: string; avatar_url?: string | null };
  division?: Division;
  canSwitchDivision?: boolean;
  logoUrl?: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const brandLogo = logoUrl || CHA_IMAGES.logo;
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const role = isPortalRole(profile.role) ? profile.role : null;
  const nav = useMemo(
    () => (role ? PORTAL_NAV.filter((item) => canAccessFeature(role, item.feature)) : []),
    [role],
  );
  const activeItem =
    nav.find((item) => isItemActive(item, pathname)) || nav[0];
  const dashboardItem = nav.find((item) => item.feature === 'dashboard');
  const isDashboard = pathname === '/portal';

  const groups = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: nav.filter((item) => item.group === group && item.feature !== 'dashboard'),
      })).filter((g) => g.items.length > 0),
    [nav],
  );

  /** Only the group containing the current page is opened; refreshing always closes the rest. */
  const activeGroup =
    activeItem && activeItem.feature !== 'dashboard'
      ? groups.find((g) => g.items.some((item) => isItemActive(item, pathname)))?.group ?? null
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

  const displayName = profile.full_name || profile.email || 'Portal user';
  const roleLabel = role ? PORTAL_ROLE_LABELS[role as PortalRole] : 'Portal user';
  const canSeeAnnouncements = role ? canAccessFeature(role, 'announcements') : false;

  const bottomItems = useMemo(() => {
    const picked: PortalNavItem[] = [];
    for (const feature of BOTTOM_PRIORITY) {
      const item = nav.find((entry) => entry.feature === feature);
      if (item) picked.push(item);
      if (picked.length >= 3) break;
    }
    return picked;
  }, [nav]);

  function toggleGroup(group: string) {
    setOpenGroup((current) => (current === group ? null : group));
  }

  async function signOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/portal/login');
    router.refresh();
  }

  function renderProfileFooter() {
    return (
      <div className="shrink-0 border-t border-white/10 p-3.5">
        <Link
          href="/portal/profile"
          onClick={() => setOpen(false)}
          className="group flex items-center gap-3 rounded-xl sm:rounded-2xl p-2 transition hover:bg-white/10"
        >
          <Avatar name={displayName} url={profile.avatar_url} className="h-10 w-10 text-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white group-hover:text-brand-gold">{displayName}</span>
            <span className="block truncate text-[11px] text-blue-200">{roleLabel}</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-blue-200/70 transition group-hover:translate-x-0.5 group-hover:text-brand-gold" />
        </Link>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-[0.98] disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" /> {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    );
  }

  function renderSidebarBody() {
    return (
      <>
        <div className="shrink-0 border-b border-white/10 px-4 py-3.5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200/60">School section</p>
          {canSwitchDivision ? (
            <DivisionSwitcher active={division} tone="dark" />
          ) : (
            <p className="text-xs font-semibold text-white">{DIVISION_LABELS[division]}</p>
          )}
        </div>

        {/* Dashboard is pinned above the scrolling list so it always stays visible. */}
        {dashboardItem ? (
          <div className="shrink-0 px-3 py-3">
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
          aria-label="Portal navigation"
        >
          {groups.map(({ group, items }) => {
            const isOpen = openGroup === group;
            const hasActive = items.some((item) => isItemActive(item, pathname));
            return (
              <div key={group}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group)}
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
                          const Icon = portalIcon(item.icon);
                          const active = isItemActive(item, pathname);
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
        {renderProfileFooter()}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar: menu on the left, profile/avatar menu on the right */}
      <div className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/95 px-2.5 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="tap-highlight-none flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95"
          aria-label="Open portal menu"
          aria-expanded={open}
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/portal" className="flex min-w-0 flex-1 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brandLogo} alt="Creative Hands Academy logo" className="h-9 w-auto shrink-0 object-contain sm:h-10" />
          <span className="min-w-0">
            <span className="block truncate font-heading text-sm font-bold leading-tight text-slate-900">
              {activeItem?.label || 'School Portal'}
            </span>
            <span className="block truncate text-[10px] text-slate-500">
              {division !== 'all' ? DIVISION_SHORT_LABELS[division] : 'Creative Hands Academy'}
            </span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5">
          {canSeeAnnouncements ? (
            <Link
              href="/portal/announcements"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-brand-blue/40 hover:bg-brand-blueSoft hover:text-brand-blue sm:flex"
              aria-label="Announcements"
              title="Announcements"
            >
              <Bell className="h-[17px] w-[17px]" aria-hidden="true" />
            </Link>
          ) : null}
          <ThemeToggle className="h-9 w-9 rounded-xl" />
          <ProfileMenu
            displayName={displayName}
            email={profile.email}
            roleLabel={roleLabel}
            avatarUrl={profile.avatar_url}
            canSeeAnnouncements={canSeeAnnouncements}
            signingOut={signingOut}
            onSignOut={signOut}
          />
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
              aria-label="Portal menu"
            >
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
                <span className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={brandLogo} alt="Creative Hands Academy logo" className="h-10 w-auto shrink-0 object-contain" />
                  <span className="font-heading text-sm font-bold">School Portal</span>
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
                  aria-label="Close portal menu"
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brandLogo} alt="Creative Hands Academy logo" className="h-12 w-auto shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="font-heading text-sm font-bold leading-tight">School Portal</p>
              <p className="truncate text-[11px] text-blue-200">Creative Hands Academy</p>
            </div>
          </div>
          {renderSidebarBody()}
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-6 backdrop-blur-xl lg:flex">
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-bold text-slate-900">{activeItem?.label || 'School Portal'}</p>
              <p className="truncate text-xs text-slate-500">Creative Hands Academy school portal</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {division !== 'all' ? (
                <span className="hidden rounded-full bg-brand-goldSoft px-3 py-1 text-xs font-bold text-brand-blue xl:inline-flex">
                  {DIVISION_SHORT_LABELS[division]}
                </span>
              ) : null}
              <span className="hidden rounded-full bg-brand-blueSoft px-3 py-1 text-xs font-semibold text-brand-blue xl:inline-flex">
                {roleLabel}
              </span>
              <ThemeToggle />
              {canSeeAnnouncements ? (
                <Link
                  href="/portal/announcements"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-brand-line bg-white text-brand-blue transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-blue/40 hover:bg-brand-blueSoft hover:shadow-soft active:scale-95"
                  aria-label="Announcements"
                  title="Announcements"
                >
                  <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
                </Link>
              ) : null}
              {role === 'super_admin' ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blueSoft px-3.5 py-2 text-xs font-semibold text-brand-blue transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-blue hover:text-white hover:shadow-soft"
                >
                  <Shield className="h-3.5 w-3.5" /> Website CMS
                </Link>
              ) : null}
              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-blue hover:text-brand-blue hover:shadow-sm"
              >
                View website <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <ProfileMenu
                displayName={displayName}
                email={profile.email}
                roleLabel={roleLabel}
                avatarUrl={profile.avatar_url}
                canSeeAnnouncements={canSeeAnnouncements}
                signingOut={signingOut}
                onSignOut={signOut}
              />
            </div>
          </header>

          <main className="p-2.5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 lg:p-8">
            <div key={pathname} className="page-enter mx-auto w-full max-w-[1500px]">
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Portal quick navigation"
        className="mobile-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-1.5 shadow-[0_-10px_30px_-24px_rgba(10,30,92,0.45)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around gap-0.5">
          {dashboardItem ? (
            <BottomLink item={dashboardItem} active={isDashboard} />
          ) : null}
          {bottomItems.map((item) => (
            <BottomLink key={item.href} item={item} active={isItemActive(item, pathname)} />
          ))}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="tap-highlight-none relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold text-slate-500 transition active:scale-95"
            aria-label="Open all portal pages"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Menu className="h-4 w-4" />
            </span>
            More
          </button>
        </div>
      </nav>

      <PortalFeedbackHost />
    </div>
  );
}

function BottomLink({ item, active }: { item: PortalNavItem; active: boolean }) {
  const Icon = portalIcon(item.icon);
  return (
    <Link
      href={item.href}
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
      <span className="max-w-full truncate">{item.label.split(' ')[0]}</span>
    </Link>
  );
}
