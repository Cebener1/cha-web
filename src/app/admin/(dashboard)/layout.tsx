import { AdminShell } from '@/components/admin/AdminShell';
import { requireStaff } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireStaff();
  return (
    <AdminShell
      profile={{ full_name: profile.full_name, email: profile.email, role: profile.role, avatar_url: profile.avatar_url ?? null }}
    >
      {children}
    </AdminShell>
  );
}
