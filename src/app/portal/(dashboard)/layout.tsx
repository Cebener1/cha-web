import { PortalShell } from '@/components/portal/PortalShell';
import { requirePortal } from '@/lib/portal/auth';
import { getDivisionContext } from '@/lib/portal/division';

export const dynamic = 'force-dynamic';

export default async function PortalDashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requirePortal();
  const division = await getDivisionContext(profile);
  return (
    <PortalShell
      profile={{ full_name: profile.full_name, email: profile.email, role: profile.role, avatar_url: profile.avatar_url ?? null }}
      division={division.active}
      canSwitchDivision={division.canSwitch}
    >
      {children}
    </PortalShell>
  );
}
