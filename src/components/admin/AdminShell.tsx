'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ExternalLink,
  FileText,
  GraduationCap,
  Images,
  Inbox,
  LayoutDashboard,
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
import { ADMIN_NAV, ROLE_LABELS, roleCanAccess } from '@/lib/defaults';
import { createClient } from '@/lib/supabase/client';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { cn } from '@/lib/utils';
import type { AppRole } from '@/lib/types';
import { LayoutGrid } from 'lucide-react';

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

export function AdminShell({
  profile,
  children,
}: {
  profile: { full_name: string | null; email: string | null; role: AppRole };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const nav = ADMIN_NAV.filter((item) => roleCanAccess(profile.role, item.minRole));
  const activeItem = nav.find((item) =>
    item.href === '/admin' ? pathname === '/admin' : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const displayName = profile.full_name || profile.email || 'Staff member';

  async function signOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-blue font-heading text-[11px] font-extrabold text-white">
            CHA
          </span>
          <span className="font-heading text-sm font-bold text-slate-900">Admin CMS</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
          aria-label="Open admin menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <ThemeToggle />
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)}>
          <aside
            className="flex h-full w-[280px] max-w-[85vw] flex-col bg-brand-blueDark text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="font-heading text-sm font-bold">CHA Admin CMS</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
                aria-label="Close admin menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarNav nav={nav} pathname={pathname} />
            <div className="border-t border-white/10 p-4">
              <p className="truncate text-sm font-semibold text-white">{displayName}</p>
              <p className="truncate text-xs text-blue-200">{ROLE_LABELS[profile.role]}</p>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <LogOut className="h-4 w-4" /> {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col bg-brand-blueDark text-white lg:flex">
          <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-gold to-brand-orange font-heading text-xs font-extrabold text-brand-blueDark">
              CHA
            </span>
            <div>
              <p className="font-heading text-sm font-bold leading-tight">Admin CMS</p>
              <p className="text-[11px] text-blue-200">Creative Hands Academy</p>
            </div>
          </div>
          <SidebarNav nav={nav} pathname={pathname} />
          <div className="border-t border-white/10 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gold font-heading text-xs font-bold text-brand-blueDark">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{displayName}</p>
                <p className="truncate text-[11px] text-blue-200">{ROLE_LABELS[profile.role]}</p>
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
              <p className="font-heading text-base font-bold text-slate-900">{activeItem?.label || 'Admin'}</p>
              <p className="text-xs text-slate-500">Manage the Creative Hands Academy website</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-brand-blueSoft px-3 py-1 text-xs font-semibold text-brand-blue">
                {ROLE_LABELS[profile.role]}
              </span>
              <ThemeToggle />
              {profile.role === 'super_admin' ? (
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-blueSoft px-3.5 py-2 text-xs font-semibold text-brand-blue transition hover:bg-brand-blue hover:text-white"
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> School portal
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

function SidebarNav({
  nav,
  pathname,
}: {
  nav: ReadonlyArray<{ href: string; label: string; icon: string; minRole: string }>;
  pathname: string;
}) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
      {nav.map((item) => {
        const Icon = ICONS[item.icon] || LayoutDashboard;
        const active = item.href === '/admin' ? pathname === '/admin' : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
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
    </nav>
  );
}
