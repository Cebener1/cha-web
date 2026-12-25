import { PortalShell } from '@/components/portal/PortalShell';
import { requirePortal } from '@/lib/portal/auth';

export const dynamic = 'force-dynamic';

export default async function PortalDashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requirePortal();
  return (
    <PortalShell profile={{ full_name: profile.full_name, email: profile.email, role: profile.role }}>
      {children}
    </PortalShell>
  );
}
