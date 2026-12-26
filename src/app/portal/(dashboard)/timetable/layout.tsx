import { requirePortal } from '@/lib/portal/auth';

export default async function TimetableLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('timetable');
  return <>{children}</>;
}
