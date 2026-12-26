import { requirePortal } from '@/lib/portal/auth';

export default async function AttendanceLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('attendance');
  return <>{children}</>;
}
