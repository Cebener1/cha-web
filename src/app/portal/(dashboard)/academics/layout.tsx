import { requirePortal } from '@/lib/portal/auth';

export default async function AcademicsLayout({ children }: { children: React.ReactNode }) {
  await requirePortal('academics');
  return <>{children}</>;
}
