import { requirePortal } from '@/lib/portal/auth';

export default async function AssignmentsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('assignments');
  return <>{children}</>;
}
