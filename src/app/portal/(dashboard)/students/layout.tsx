import { requirePortal } from '@/lib/portal/auth';

export default async function StudentsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('students');
  return <>{children}</>;
}
